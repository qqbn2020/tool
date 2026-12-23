/**
 * Parquet 最小读取器（纯 JS，零依赖）：
 * 支持 PAR1 魔数、Thrift Compact footer、flat schema（不支持嵌套 / REPEATED）、
 * 编码 PLAIN / PLAIN_DICTIONARY / RLE_DICTIONARY，压缩 UNCOMPRESSED / SNAPPY / GZIP。
 * 只读取前 N 行做预览，不加载整份数据。
 */
import { ThriftReader, asList, asNumber, asString, asStruct, type ThriftStruct } from './thrift'
import { snappyDecompress } from './snappy'

export interface ColumnInfo {
  name: string
  type: string
  converted: string
  optional: boolean
  codec: string
}

export interface PreviewResult {
  numRows: number
  rowGroups: number
  columns: ColumnInfo[]
  rows: unknown[][]
  truncated: boolean
  notes: string[]
  createdAt: string
  createdBy: string
}

const PHYSICAL_TYPES = [
  'BOOLEAN',
  'INT32',
  'INT64',
  'INT96',
  'FLOAT',
  'DOUBLE',
  'BYTE_ARRAY',
  'FIXED_LEN_BYTE_ARRAY',
]

const CONVERTED_TYPES: Record<number, string> = {
  0: 'UTF8',
  1: 'MAP',
  2: 'MAP_KEY_VALUE',
  3: 'LIST',
  4: 'ENUM',
  5: 'DECIMAL',
  6: 'DATE',
  7: 'TIME_MILLIS',
  8: 'TIME_MICROS',
  9: 'TIMESTAMP_MILLIS',
  10: 'TIMESTAMP_MICROS',
  11: 'UINT_8',
  12: 'UINT_16',
  13: 'UINT_32',
  14: 'UINT_64',
  15: 'INT_8',
  16: 'INT_16',
  17: 'INT_32',
  18: 'INT_64',
  19: 'JSON',
  20: 'BSON',
  21: 'INTERVAL',
}

const CODECS: Record<number, string> = {
  0: 'UNCOMPRESSED',
  1: 'SNAPPY',
  2: 'GZIP',
  3: 'LZO',
  4: 'BROTLI',
  5: 'LZ4',
  6: 'ZSTD',
  7: 'LZ4_RAW',
}

const bitWidthFor = (maxLevel: number) => {
  let width = 0
  while (1 << width <= maxLevel) width += 1
  return Math.max(0, width)
}

const readInt32LE = (data: Uint8Array, offset: number) =>
  data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)

const readVarintAt = (data: Uint8Array, offset: number) => {
  let value = 0
  let shift = 0
  let pos = offset
  for (let i = 0; i < 5; i++) {
    if (pos >= data.length) throw new Error('RLE 头部被截断')
    const byte = data[pos++]
    value |= (byte & 0x7f) << shift
    if ((byte & 0x80) === 0) return { value, next: pos }
    shift += 7
  }
  throw new Error('RLE 头部非法')
}

/** RLE / Bit-Packed 混合解码（Parquet 的 levels 与字典索引都用它） */
function readRleHybrid(data: Uint8Array, bitWidth: number, count: number): number[] {
  const out: number[] = []
  if (bitWidth === 0) {
    out.length = count
    out.fill(0)
    return out
  }
  let pos = 0
  const byteWidth = Math.ceil(bitWidth / 8)
  while (out.length < count && pos < data.length) {
    const head = readVarintAt(data, pos)
    pos = head.next
    if (head.value & 1) {
      const groups = head.value >>> 1
      const totalValues = groups * 8
      const totalBytes = groups * bitWidth
      if (pos + totalBytes > data.length) throw new Error('RLE 位打包数据被截断')
      let bitOffset = 0
      for (let i = 0; i < totalValues && out.length < count; i++) {
        let value = 0
        for (let bit = 0; bit < bitWidth; bit++) {
          const byteIndex = pos + ((bitOffset + bit) >> 3)
          const bitIndex = (bitOffset + bit) & 7
          if (data[byteIndex] & (1 << bitIndex)) value |= 1 << bit
        }
        out.push(value)
        bitOffset += bitWidth
      }
      pos += totalBytes
    } else {
      const runLength = head.value >>> 1
      if (pos + byteWidth > data.length) throw new Error('RLE 重复段被截断')
      let value = 0
      for (let i = 0; i < byteWidth; i++) value |= data[pos + i] << (8 * i)
      pos += byteWidth
      for (let i = 0; i < runLength && out.length < count; i++) out.push(value)
    }
  }
  while (out.length < count) out.push(0)
  return out
}

const decodeDecimal = (raw: Uint8Array, scale: number): string => {
  if (!raw.length) return '0'
  let value = BigInt(0)
  let negative = (raw[0] & 0x80) !== 0
  const bytes = negative
    ? (() => {
        const copy = Uint8Array.from(raw)
        for (let i = 0; i < copy.length; i++) copy[i] = copy[i] ^ 0xff
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i] === 0xff) copy[i] = 0
          else {
            copy[i] += 1
            break
          }
        }
        return copy
      })()
    : raw
  for (let i = 0; i < bytes.length; i++) value = (value << 8n) | BigInt(bytes[i])
  const text = value.toString()
  if (scale <= 0) return (negative ? '-' : '') + text
  const padded = text.padStart(scale + 1, '0')
  return `${negative ? '-' : ''}${padded.slice(0, -scale)}.${padded.slice(-scale)}`
}

const formatTimestamp = (millis: number): string => {
  if (!Number.isFinite(millis)) return String(millis)
  const date = new Date(millis)
  if (Number.isNaN(date.getTime())) return String(millis)
  return date.toISOString().replace('T', ' ').replace('.000Z', ' UTC')
}

const julianToISO = (raw: Uint8Array): string => {
  if (raw.length < 12) return Array.from(raw).join(',')
  const nanos =
    BigInt(raw[0]) |
    (BigInt(raw[1]) << 8n) |
    (BigInt(raw[2]) << 16n) |
    (BigInt(raw[3]) << 24n) |
    (BigInt(raw[4]) << 32n) |
    (BigInt(raw[5]) << 40n) |
    (BigInt(raw[6]) << 48n) |
    (BigInt(raw[7]) << 56n)
  const julianDay = BigInt(readInt32LE(raw, 8))
  const days = julianDay - 2440588n
  const millis = days * 86_400_000n + nanos / 1_000_000n
  const date = new Date(Number(millis))
  if (Number.isNaN(date.getTime())) return `${julianDay}:${nanos}`
  return date.toISOString().replace('T', ' ').replace('.000Z', ' UTC')
}

interface ColumnSchema {
  name: string
  physical: number
  typeLength: number
  converted: number
  scale: number
  precision: number
  repetition: number
}

/** 把字节列按逻辑类型转成可读值 */
function binaryToValue(raw: Uint8Array, schema: ColumnSchema): unknown {
  const { converted, scale } = schema
  if (converted === 0 || converted === 4 || converted === 19) {
    try {
      return new TextDecoder('utf-8', { fatal: false }).decode(raw)
    } catch {
      return Array.from(raw).join(',')
    }
  }
  if (converted === 5) return decodeDecimal(raw, scale)
  if (converted === 20) return `BSON(${raw.length}B)`
  return Array.from(raw.slice(0, 32)).join(',') + (raw.length > 32 ? '…' : '')
}

/** 整数列的逻辑类型包装（日期 / 时间戳 / 无符号） */
function wrapInt(value: number, schema: ColumnSchema): unknown {
  const { converted } = schema
  if (converted === 6) {
    const date = new Date(value * 86_400_000)
    return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10)
  }
  if (converted === 9) return formatTimestamp(value)
  if (converted === 7) return `${(value / 1000).toFixed(3)}s`
  if (converted === 8) return `${(value / 1_000_000).toFixed(6)}s`
  if (converted === 11) return value & 0xff
  if (converted === 12) return value & 0xffff
  if (converted === 13) return value >>> 0
  return value
}

/** DELTA_BINARY_PACKED：首值 + 分块差值 + 每小块的位宽 */
function decodeDeltaBinaryPacked(data: Uint8Array, count: number): number[] {
  const out: number[] = []
  if (count <= 0) return out
  let pos = 0
  const nextVarint = () => {
    const result = readVarintAt(data, pos)
    pos = result.next
    return result.value
  }
  const blockSize = nextVarint()
  const miniBlocks = nextVarint()
  const totalCount = nextVarint()
  const firstRaw = readVarintAt(data, pos)
  pos = firstRaw.next
  let current = (firstRaw.value >>> 1) ^ -(firstRaw.value & 1)
  out.push(current)
  if (blockSize <= 0 || miniBlocks <= 0) return out.slice(0, count)
  const valuesPerMini = Math.floor(blockSize / miniBlocks)
  const limit = Math.min(totalCount, count)

  while (out.length < limit) {
    if (pos >= data.length) break
    const minRaw = readVarintAt(data, pos)
    pos = minRaw.next
    const minDelta = (minRaw.value >>> 1) ^ -(minRaw.value & 1)
    if (pos + miniBlocks > data.length) break
    const widths = data.subarray(pos, pos + miniBlocks)
    pos += miniBlocks
    for (let mini = 0; mini < miniBlocks && out.length < limit; mini++) {
      const width = widths[mini]
      const byteCount = Math.ceil((valuesPerMini * width) / 8)
      if (pos + byteCount > data.length) throw new Error('DELTA_BINARY_PACKED 数据被截断')
      let bitOffset = 0
      for (let i = 0; i < valuesPerMini && out.length < limit; i++) {
        let delta = 0
        for (let bit = 0; bit < width; bit++) {
          const byteIndex = pos + ((bitOffset + bit) >> 3)
          const bitIndex = (bitOffset + bit) & 7
          if (data[byteIndex] & (1 << bitIndex)) delta |= 1 << bit
        }
        bitOffset += width
        current += minDelta + delta
        out.push(current)
      }
      pos += byteCount
    }
  }
  return out.slice(0, count)
}

/** DELTA_LENGTH_BYTE_ARRAY：长度用 DELTA_BINARY_PACKED，随后是拼接的字节 */
function decodeDeltaLengthByteArray(data: Uint8Array, count: number): Uint8Array[] {
  const lengths = decodeDeltaBinaryPacked(data, count).map((length) => Math.max(0, Math.trunc(length)))
  let pos = 0
  // 跳过 DELTA 头：blockSize / miniBlocks / totalCount / firstValue / 各块
  let cursor = 0
  const skipVarint = () => {
    const result = readVarintAt(data, cursor)
    cursor = result.next
    return result.value
  }
  const blockSize = skipVarint()
  const miniBlocks = skipVarint()
  const totalCount = skipVarint()
  skipVarint()
  const valuesPerMini = Math.floor(blockSize / Math.max(1, miniBlocks))
  let readCount = 1
  while (readCount < Math.min(totalCount, count) && cursor < data.length) {
    skipVarint() // min delta
    if (cursor + miniBlocks > data.length) break
    const widths = data.subarray(cursor, cursor + miniBlocks)
    cursor += miniBlocks
    for (let mini = 0; mini < miniBlocks && readCount < Math.min(totalCount, count); mini++) {
      const byteCount = Math.ceil((valuesPerMini * widths[mini]) / 8)
      cursor += byteCount
      readCount += valuesPerMini
    }
  }
  pos = cursor
  const values: Uint8Array[] = []
  for (let i = 0; i < count; i++) {
    const length = lengths[i] ?? 0
    if (pos + length > data.length) break
    values.push(data.subarray(pos, pos + length))
    pos += length
  }
  return values
}

/** DELTA_BYTE_ARRAY：前缀长度 + 后缀（DELTA_LENGTH_BYTE_ARRAY） */
function decodeDeltaByteArray(data: Uint8Array, count: number): Uint8Array[] {
  const prefixLengths = decodeDeltaBinaryPacked(data, count).map((length) => Math.max(0, Math.trunc(length)))
  // 计算 DELTA_LENGTH 头占用的字节数，后缀从其后开始
  let cursor = 0
  const skipVarint = () => {
    const result = readVarintAt(data, cursor)
    cursor = result.next
    return result.value
  }
  const blockSize = skipVarint()
  const miniBlocks = skipVarint()
  const totalCount = skipVarint()
  skipVarint()
  const valuesPerMini = Math.floor(blockSize / Math.max(1, miniBlocks))
  let readCount = 1
  while (readCount < Math.min(totalCount, count) && cursor < data.length) {
    skipVarint()
    if (cursor + miniBlocks > data.length) break
    const widths = data.subarray(cursor, cursor + miniBlocks)
    cursor += miniBlocks
    for (let mini = 0; mini < miniBlocks && readCount < Math.min(totalCount, count); mini++) {
      cursor += Math.ceil((valuesPerMini * widths[mini]) / 8)
      readCount += valuesPerMini
    }
  }
  const suffixes = decodeDeltaLengthByteArray(data.subarray(cursor), count)
  const values: Uint8Array[] = []
  let previous = new Uint8Array(0)
  for (let i = 0; i < suffixes.length; i++) {
    const prefix = Math.min(previous.length, prefixLengths[i] ?? 0)
    const merged = new Uint8Array(prefix + suffixes[i].length)
    merged.set(previous.subarray(0, prefix), 0)
    merged.set(suffixes[i], prefix)
    values.push(merged)
    previous = merged
  }
  return values
}

/** BYTE_STREAM_SPLIT：按字节分平面存储的浮点 */
function decodeByteStreamSplit(data: Uint8Array, count: number, width: number): number[] {
  const total = width * count
  if (data.length < total) throw new Error('BYTE_STREAM_SPLIT 数据被截断')
  const buffer = new Uint8Array(total)
  for (let byteIndex = 0; byteIndex < width; byteIndex++) {
    for (let i = 0; i < count; i++) buffer[i * width + byteIndex] = data[byteIndex * count + i]
  }
  const view = new DataView(buffer.buffer)
  const values: number[] = []
  for (let i = 0; i < count; i++) {
    values.push(width === 4 ? view.getFloat32(i * 4, true) : view.getFloat64(i * 8, true))
  }
  return values
}

function decodePlain(
  data: Uint8Array,
  schema: ColumnSchema,
  count: number,
  offset = 0,
): unknown[] {
  const values: unknown[] = []
  const { physical, typeLength } = schema
  let pos = offset
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)

  const decodeBytes = (raw: Uint8Array): unknown => binaryToValue(raw, schema)

  const wrapInteger = (value: number): unknown => wrapInt(value, schema)

  for (let i = 0; i < count; i++) {
    if (physical === 0) {
      const index = i >> 3
      if (index >= data.length) break
      values.push(Boolean(data[index] & (1 << (i & 7))))
      continue
    }
    if (physical === 1 || physical === 4) {
      if (pos + 4 > data.length) break
      values.push(physical === 1 ? wrapInteger(view.getInt32(pos, true)) : view.getFloat32(pos, true))
      pos += 4
      continue
    }
    if (physical === 2 || physical === 5) {
      if (pos + 8 > data.length) break
      if (physical === 2) {
        const value = view.getBigInt64(pos, true)
        values.push(
          schema.converted === 10
            ? `${(Number(value) / 1_000_000).toFixed(6)}s`
            : value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER)
              ? wrapInteger(Number(value))
              : value.toString(),
        )
      } else {
        values.push(view.getFloat64(pos, true))
      }
      pos += 8
      continue
    }
    if (physical === 3) {
      if (pos + 12 > data.length) break
      values.push(julianToISO(data.subarray(pos, pos + 12)))
      pos += 12
      continue
    }
    if (physical === 6) {
      if (pos + 4 > data.length) break
      const length = readInt32LE(data, pos)
      pos += 4
      if (length < 0 || pos + length > data.length) break
      values.push(decodeBytes(data.subarray(pos, pos + length)))
      pos += length
      continue
    }
    if (physical === 7) {
      if (typeLength <= 0) throw new Error('FIXED_LEN_BYTE_ARRAY 缺少 type_length')
      if (pos + typeLength > data.length) break
      values.push(decodeBytes(data.subarray(pos, pos + typeLength)))
      pos += typeLength
      continue
    }
    throw new Error(`不支持的物理类型 ${physical}`)
  }
  return values
}

async function decompress(codec: number, payload: Uint8Array, expected: number): Promise<Uint8Array> {
  if (codec === 0) return payload
  if (codec === 1) return snappyDecompress(payload)
  if (codec === 2) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('当前浏览器不支持 GZIP 解压，请换新版 Chrome/Edge')
    }
    const stream = new Blob([payload as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
    const buffer = await new Response(stream).arrayBuffer()
    return new Uint8Array(buffer)
  }
  throw new Error(
    `该文件使用 ${CODECS[codec] ?? `未知 codec(${codec})`} 压缩，浏览器端只支持 UNCOMPRESSED / SNAPPY / GZIP，请先用 pyarrow 重写为 snappy 编码`,
  )
}

interface PageHeaderInfo {
  type: number
  uncompressedSize: number
  compressedSize: number
  data?: ThriftStruct
  dictionary?: ThriftStruct
  dataV2?: ThriftStruct
  headerEnd: number
}

function readPageHeader(bytes: Uint8Array, offset: number): PageHeaderInfo {
  const reader = new ThriftReader(bytes, offset)
  const struct = reader.readStruct()
  return {
    type: asNumber(struct[1], -1),
    uncompressedSize: asNumber(struct[2]),
    compressedSize: asNumber(struct[3]),
    data: asStruct(struct[5]),
    dictionary: asStruct(struct[7]),
    dataV2: asStruct(struct[8]),
    headerEnd: reader.pos,
  }
}

/** 按页内编码解码出值数组 */
function decodePageValues(
  raw: Uint8Array,
  offset: number,
  schema: ColumnSchema,
  encoding: number,
  count: number,
  dictionary: unknown[] | null,
): unknown[] {
  if (count <= 0) return []
  if (encoding === 0) return decodePlain(raw, schema, count, offset)

  if (encoding === 2 || encoding === 8) {
    if (!dictionary) throw new Error('字典编码页前面缺少字典页')
    if (offset >= raw.length) return []
    const bitWidth = raw[offset]
    const indices = readRleHybrid(raw.subarray(offset + 1), bitWidth, count)
    return indices.map((index) => dictionary[index] ?? null)
  }

  if (encoding === 3) {
    // RLE：布尔列最常见的编码，格式是 4 字节长度 + RLE/位打包
    if (schema.physical !== 0) throw new Error('RLE 编码只支持布尔列')
    if (offset + 4 > raw.length) return []
    const length = readInt32LE(raw, offset)
    if (length < 0 || offset + 4 + length > raw.length) throw new Error('RLE 布尔数据越界')
    const bits = readRleHybrid(raw.subarray(offset + 4, offset + 4 + length), 1, count)
    return bits.map((value) => value === 1)
  }

  if (encoding === 5) {
    return decodeDeltaBinaryPacked(raw.subarray(offset), count).map((value) => wrapInt(value, schema))
  }

  if (encoding === 6) {
    return decodeDeltaLengthByteArray(raw.subarray(offset), count).map((value) => binaryToValue(value, schema))
  }

  if (encoding === 7) {
    return decodeDeltaByteArray(raw.subarray(offset), count).map((value) => binaryToValue(value, schema))
  }

  if (encoding === 9) {
    if (schema.physical === 4) return decodeByteStreamSplit(raw.subarray(offset), count, 4)
    if (schema.physical === 5) return decodeByteStreamSplit(raw.subarray(offset), count, 8)
    throw new Error('BYTE_STREAM_SPLIT 只支持 FLOAT / DOUBLE')
  }

  throw new Error(
    `暂不支持的数据页编码 ${encoding}（已支持 PLAIN / 字典 / RLE / DELTA_BINARY_PACKED / DELTA_LENGTH_BYTE_ARRAY / DELTA_BYTE_ARRAY / BYTE_STREAM_SPLIT）`,
  )
}

async function readColumnChunk(
  bytes: Uint8Array,
  schema: ColumnSchema,
  codec: number,
  start: number,
  numValues: number,
  needed: number,
  notes: string[],
): Promise<unknown[]> {
  const values: unknown[] = []
  const maxDef = schema.repetition === 1 ? 1 : 0
  let dictionary: unknown[] | null = null
  let pos = start
  let pages = 0

  while (values.length < needed && pages < 5000) {
    pages += 1
    if (pos <= 0 || pos + 8 > bytes.length) break
    const header = readPageHeader(bytes, pos)
    const payloadStart = header.headerEnd
    if (header.compressedSize < 0 || payloadStart + header.compressedSize > bytes.length) {
      throw new Error('页数据越界，文件可能损坏')
    }
    const payload = bytes.subarray(payloadStart, payloadStart + header.compressedSize)
    pos = payloadStart + header.compressedSize

    if (header.type === 1) continue

    if (header.type === 2) {
      const dictCount = asNumber(header.dictionary?.[1], 0)
      const raw = await decompress(codec, payload, header.uncompressedSize)
      dictionary = decodePlain(raw, schema, Math.min(dictCount, 5_000_000))
      continue
    }

    if (header.type === 0) {
      const raw = await decompress(codec, payload, header.uncompressedSize)
      const pageValues = asNumber(header.data?.[1], numValues)
      const encoding = asNumber(header.data?.[2], 0)
      let offset = 0
      let presentCount = pageValues
      if (maxDef > 0) {
        if (offset + 4 > raw.length) break
        const length = readInt32LE(raw, offset)
        offset += 4
        if (length < 0 || offset + length > raw.length) throw new Error('定义层数据越界')
        const levels = readRleHybrid(raw.subarray(offset, offset + length), bitWidthFor(maxDef), pageValues)
        offset += length
        presentCount = levels.reduce((sum, level) => sum + (level === maxDef ? 1 : 0), 0)
      }
      const want = Math.min(presentCount, needed - values.length)
      if (want <= 0) continue
      values.push(...decodePageValues(raw, offset, schema, encoding, want, dictionary))
      continue
    }

    if (header.type === 3) {
      const numValuesInPage = asNumber(header.dataV2?.[1], 0)
      const encoding = asNumber(header.dataV2?.[4], 0)
      const defLength = asNumber(header.dataV2?.[5], 0)
      const repLength = asNumber(header.dataV2?.[6], 0)
      const isCompressed = header.dataV2?.[7] !== false
      const levelsLength = defLength + repLength
      if (levelsLength > payload.length) throw new Error('V2 页层级数据越界')
      const defData = payload.subarray(repLength, repLength + defLength)
      let presentCount = numValuesInPage
      if (maxDef > 0 && defLength > 0) {
        const levels = readRleHybrid(defData, bitWidthFor(maxDef), numValuesInPage)
        presentCount = levels.reduce((sum, level) => sum + (level === maxDef ? 1 : 0), 0)
      }
      const valuePayload = payload.subarray(levelsLength)
      const raw = isCompressed
        ? await decompress(codec, valuePayload, Math.max(0, header.uncompressedSize - levelsLength))
        : valuePayload
      const want = Math.min(presentCount, needed - values.length)
      if (want <= 0) continue
      values.push(...decodePageValues(raw, 0, schema, encoding, want, dictionary))
      continue
    }

    notes.push(`跳过未知页类型 ${header.type}`)
  }

  return values
}

export async function readParquet(bytes: Uint8Array, maxRows = 200): Promise<PreviewResult> {
  if (bytes.length < 12) throw new Error('文件太小，不是有效的 Parquet')
  const magicHead = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
  const magicTail = String.fromCharCode(
    bytes[bytes.length - 4],
    bytes[bytes.length - 3],
    bytes[bytes.length - 2],
    bytes[bytes.length - 1],
  )
  if (magicHead !== 'PAR1' || magicTail !== 'PAR1') throw new Error('缺少 PAR1 魔数，不是 Parquet 文件')

  const footerLength = readInt32LE(bytes, bytes.length - 8)
  if (footerLength <= 0 || footerLength > bytes.length - 12) throw new Error('footer 长度非法，文件可能损坏')
  const footerStart = bytes.length - 8 - footerLength

  const footerReader = new ThriftReader(bytes, footerStart)
  const meta = footerReader.readStruct()

  const notes: string[] = []
  const schemaList = asList(meta[2]).map((item) => asStruct(item) ?? {})
  if (!schemaList.length) throw new Error('footer 中没有 schema')
  const root = schemaList[0]
  const rootChildren = asNumber(root[5], 0)
  if (rootChildren <= 0) throw new Error('schema 为空')

  const children: ColumnSchema[] = []
  for (let i = 1; i < schemaList.length; i++) {
    const element = schemaList[i]
    if (asNumber(element[5], 0) > 0) {
      throw new Error(
        '这份文件的 schema 含嵌套结构（struct / list / map），当前预览器只支持平铺表；请先在 DuckDB 或 pandas 里 flatten 再导出',
      )
    }
    const repetition = asNumber(element[3], 0)
    if (repetition === 2) {
      throw new Error('这份文件含 REPEATED 字段（数组列），当前预览器不支持，请先展开为多行')
    }
    children.push({
      name: asString(element[4]) || `column_${i}`,
      physical: asNumber(element[1], 6),
      typeLength: asNumber(element[2], 0),
      converted: asNumber(element[6], -1),
      scale: asNumber(element[7], 0),
      precision: asNumber(element[8], 0),
      repetition,
    })
  }
  if (!children.length) throw new Error('没有可读取的列')

  const numRows = asNumber(meta[3], 0)
  const rowGroups = asList(meta[4]).map((item) => asStruct(item) ?? {})
  const createdBy = asString(meta[6])

  const columns: ColumnInfo[] = children.map((child) => ({
    name: child.name,
    type: PHYSICAL_TYPES[child.physical] ?? `TYPE_${child.physical}`,
    converted: child.converted >= 0 ? (CONVERTED_TYPES[child.converted] ?? `CONVERTED_${child.converted}`) : '',
    optional: child.repetition === 1,
    codec: '',
  }))

  const columnValues: unknown[][] = children.map(() => [])
  let collected = 0

  for (const group of rowGroups) {
    if (collected >= maxRows) break
    const groupRows = asNumber(group[3], 0)
    const chunks = asList(group[1]).map((item) => asStruct(item) ?? {})
    if (chunks.length < children.length) {
      notes.push('某个行组的列数少于 schema，已跳过该行组')
      continue
    }
    const needed = Math.min(Math.max(0, maxRows - collected), groupRows || maxRows)
    for (let columnIndex = 0; columnIndex < children.length; columnIndex++) {
      const chunk = chunks[columnIndex]
      if (chunk[1] !== undefined) {
        throw new Error('该文件把列数据放在外部文件（file_path），浏览器端无法读取')
      }
      const metaData = asStruct(chunk[3])
      if (!metaData) {
        notes.push(`列 ${children[columnIndex].name} 缺少元数据，已用空值填充`)
        columnValues[columnIndex].push(...new Array(needed).fill(null))
        continue
      }
      const codec = asNumber(metaData[4], 0)
      const columnType = asNumber(metaData[1], children[columnIndex].physical)
      const numValues = asNumber(metaData[5], 0)
      const dataOffset = asNumber(metaData[9], 0)
      const dictionaryOffset = asNumber(metaData[11], 0)
      const start = dictionaryOffset > 0 ? Math.min(dictionaryOffset, dataOffset || dictionaryOffset) : dataOffset
      columns[columnIndex].codec = CODECS[codec] ?? `CODEC_${codec}`
      let values: unknown[] = []
      try {
        values = await readColumnChunk(
          bytes,
          { ...children[columnIndex], physical: columnType },
          codec,
          start,
          numValues,
          needed,
          notes,
        )
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err)
        throw new Error(`列「${children[columnIndex].name}」读取失败：${reason}`)
      }
      while (values.length < needed) values.push(null)
      columnValues[columnIndex].push(...values.slice(0, needed))
    }
    collected += needed
  }

  const rows: unknown[][] = []
  for (let i = 0; i < collected; i++) {
    rows.push(columnValues.map((values) => (values[i] === undefined ? null : values[i])))
  }

  return {
    numRows,
    rowGroups: rowGroups.length,
    columns,
    rows,
    truncated: collected < numRows,
    notes,
    createdAt: asString(meta[5]),
    createdBy,
  }
}
