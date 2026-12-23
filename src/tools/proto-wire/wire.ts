/**
 * 无 .proto 的 protobuf wire format 解码。
 * 只依据字段的 tag / wire type 推断结构：varint 数字、length-delimited 的字符串或嵌套消息、
 * fixed32/fixed64 的整数与浮点。类型语义（int32 / sint64 / enum）无法从字节判断，会在界面上标注可能含义。
 */

export interface WireField {
  field: number
  wireType: number
  wireLabel: string
  kind: 'varint' | 'fixed32' | 'fixed64' | 'string' | 'bytes' | 'message' | 'group'
  /** 展示用的主值 */
  value: string
  /** 补充信息：同名不同解释（如 int32/enum、float/double） */
  alt?: string
  bytesHex?: string
  children?: WireField[]
  offset: number
  length: number
}

export interface WireResult {
  fields: WireField[]
  bytes: number
  warnings: string[]
  truncated: boolean
}

const WIRE_LABEL: Record<number, string> = {
  0: 'varint',
  1: 'fixed64',
  2: 'length-delimited',
  3: 'start-group',
  4: 'end-group',
  5: 'fixed32',
}

export function hexToBytes(text: string): Uint8Array {
  const clean = text
    .replace(/0x/gi, '')
    .replace(/[\s:_-]/g, '')
    .replace(/[^0-9a-fA-F]/g, '')
  if (!clean.length) throw new Error('没有可解析的十六进制字符')
  if (clean.length % 2 !== 0) throw new Error('十六进制长度是奇数，可能少了一位')
  const bytes = new Uint8Array(clean.length / 2)
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

export function base64ToBytes(text: string): Uint8Array {
  const clean = text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) throw new Error('不是合法的 Base64')
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4)
  if (typeof atob !== 'function') throw new Error('当前环境没有 atob，可以改用 hex 输入')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

const readVarint = (bytes: Uint8Array, start: number): { value: bigint; next: number } => {
  let result = 0n
  let shift = 0n
  let pos = start
  for (let i = 0; i < 10; i += 1) {
    if (pos >= bytes.length) throw new Error('varint 读越界（数据可能被截断）')
    const byte = bytes[pos]
    pos += 1
    result |= BigInt(byte & 0x7f) << shift
    if ((byte & 0x80) === 0) return { value: result, next: pos }
    shift += 7n
  }
  throw new Error('varint 超过 10 字节，不是合法的 protobuf 编码')
}

const printableRatio = (text: string): number => {
  if (!text.length) return 0
  let printable = 0
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 0x7f && (code < 0xd800 || code > 0xdfff))) printable += 1
  }
  return printable / [...text].length
}

const decodeUtf8 = (slice: Uint8Array): string | null => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(slice)
  } catch {
    return null
  }
}

const toHex = (slice: Uint8Array): string =>
  Array.from(slice)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

const int23 = (value: bigint): string => {
  const signed = value >= 1n << 63n ? value - (1n << 64n) : value
  if (signed >= -9007199254740991n && signed <= 9007199254740991n) return signed.toString()
  return signed.toString() + '（超出安全整数范围，按 BigInt 原样显示）'
}

const zigzag = (value: bigint): string => {
  const decoded = (value >> 1n) ^ -(value & 1n)
  return decoded.toString()
}

const fixed32Value = (slice: Uint8Array, offset: number): { uint: number; int: number; float: number } => {
  const view = new DataView(slice.buffer, slice.byteOffset + offset, 4)
  return { uint: view.getUint32(0, true), int: view.getInt32(0, true), float: view.getFloat32(0, true) }
}

const fixed64Value = (slice: Uint8Array, offset: number): { double: number } => {
  const view = new DataView(slice.buffer, slice.byteOffset + offset, 8)
  return { double: view.getFloat64(0, true) }
}

/** 尝试把 length-delimited 的内容解析成嵌套消息：必须完全消费掉且字段合法 */
function tryParseMessage(slice: Uint8Array, depth: number, maxDepth: number): WireField[] | null {
  if (depth > maxDepth || slice.length === 0) return null
  try {
    const fields = parseFields(slice, depth, maxDepth, 0, slice.length)
    if (!fields.length) return null
    return fields
  } catch {
    return null
  }
}

function parseFields(bytes: Uint8Array, depth: number, maxDepth: number, start: number, end: number): WireField[] {
  const fields: WireField[] = []
  let pos = start
  while (pos < end) {
    const fieldStart = pos
    const tag = readVarint(bytes, pos)
    pos = tag.next
    const fieldNumber = Number(tag.value >> 3n)
    const wireType = Number(tag.value & 7n)
    if (fieldNumber <= 0 || fieldNumber > 536870911) throw new Error('字段号不合法：' + fieldNumber)
    if (!(wireType in WIRE_LABEL)) throw new Error('未知 wire type：' + wireType)
    if (pos > end) throw new Error('字段越过边界')

    if (wireType === 0) {
      const value = readVarint(bytes, pos)
      pos = value.next
      fields.push({
        field: fieldNumber,
        wireType,
        wireLabel: WIRE_LABEL[0],
        kind: 'varint',
        value: int23(value.value),
        alt: 'sint 解释：' + zigzag(value.value) + '；按 bool 看：' + (value.value === 0n ? 'false' : 'true'),
        offset: fieldStart,
        length: pos - fieldStart,
      })
      continue
    }
    if (wireType === 1) {
      if (pos + 8 > end) throw new Error('fixed64 越界')
      const { double } = fixed64Value(bytes, pos)
      fields.push({
        field: fieldNumber,
        wireType,
        wireLabel: WIRE_LABEL[1],
        kind: 'fixed64',
        value: Array.from(bytes.slice(pos, pos + 8)).reverse().map((b) => b.toString(16).padStart(2, '0')).join(''),
        alt: '按 double 看：' + double,
        offset: fieldStart,
        length: pos + 8 - fieldStart,
      })
      pos += 8
      continue
    }
    if (wireType === 5) {
      if (pos + 4 > end) throw new Error('fixed32 越界')
      const { uint, int, float } = fixed32Value(bytes, pos)
      fields.push({
        field: fieldNumber,
        wireType,
        wireLabel: WIRE_LABEL[5],
        kind: 'fixed32',
        value: String(uint),
        alt: '有符号：' + int + '；按 float 看：' + float,
        offset: fieldStart,
        length: pos + 4 - fieldStart,
      })
      pos += 4
      continue
    }
    if (wireType === 2) {
      const lengthVarint = readVarint(bytes, pos)
      pos = lengthVarint.next
      const length = Number(lengthVarint.value)
      if (!Number.isFinite(length) || length < 0 || pos + length > end) throw new Error('length-delimited 长度越界（' + length + ' 字节）')
      const slice = bytes.slice(pos, pos + length)
      pos += length
      const text = decodeUtf8(slice)
      const isText = text !== null && printableRatio(text) > 0.85 && !text.includes('\u0000')
      const nested = !isText && depth < maxDepth ? tryParseMessage(slice, depth + 1, maxDepth) : null
      if (nested) {
        fields.push({
          field: fieldNumber,
          wireType,
          wireLabel: WIRE_LABEL[2],
          kind: 'message',
          value: '嵌套消息（' + nested.length + ' 个字段，' + length + ' 字节）',
          children: nested,
          bytesHex: toHex(slice),
          offset: fieldStart,
          length: pos - fieldStart,
        })
      } else if (isText) {
        fields.push({
          field: fieldNumber,
          wireType,
          wireLabel: WIRE_LABEL[2],
          kind: 'string',
          value: text as string,
          bytesHex: toHex(slice),
          offset: fieldStart,
          length: pos - fieldStart,
        })
      } else {
        fields.push({
          field: fieldNumber,
          wireType,
          wireLabel: WIRE_LABEL[2],
          kind: 'bytes',
          value: toHex(slice) || '（空）',
          offset: fieldStart,
          length: pos - fieldStart,
        })
      }
      continue
    }
    if (wireType === 3) {
      // 已废弃的 group：递归读到 end-group 为止
      let cursor = pos
      let groupDepth = 1
      while (cursor < end && groupDepth > 0) {
        const inner = readVarint(bytes, cursor)
        cursor = inner.next
        const innerWire = Number(inner.value & 7n)
        if (innerWire === 3) groupDepth += 1
        if (innerWire === 4) groupDepth -= 1
        else if (innerWire === 2) {
          const lengthVarint = readVarint(bytes, cursor)
          cursor = lengthVarint.next + Number(lengthVarint.value)
        } else if (innerWire === 1) cursor += 8
        else if (innerWire === 5) cursor += 4
        else if (innerWire === 0) cursor = readVarint(bytes, cursor).next
      }
      fields.push({
        field: fieldNumber,
        wireType,
        wireLabel: WIRE_LABEL[3],
        kind: 'group',
        value: '已废弃的 group，' + (cursor - pos) + ' 字节',
        offset: fieldStart,
        length: cursor - fieldStart,
      })
      pos = cursor
      continue
    }
    if (wireType === 4) {
      // 顶层出现 end-group，说明字节流被截断或不是从消息开头开始
      throw new Error('遇到孤立的 end-group，数据可能不是完整的 protobuf 消息')
    }
  }
  return fields
}

export function decodeProto(bytes: Uint8Array, options: { maxDepth: number; byteLimit: number }): WireResult {
  if (!bytes.length) throw new Error('字节为空')
  const maxDepth = Math.max(1, Math.min(20, Math.floor(options.maxDepth) || 6))
  const byteLimit = Math.max(16, Math.min(4 * 1024 * 1024, Math.floor(options.byteLimit) || 65536))
  const warnings: string[] = []
  let slice = bytes
  if (bytes.length > byteLimit) {
    warnings.push('字节数 ' + bytes.length + ' 超过上限 ' + byteLimit + '，只解析前 ' + byteLimit + ' 字节')
    slice = bytes.slice(0, byteLimit)
  }
  const fields = parseFields(slice, 0, maxDepth, 0, slice.length)
  const truncated = bytes.length > byteLimit
  if (!fields.length) throw new Error('没有解析出任何字段，可能不是 protobuf 数据')
  warnings.push('没有 .proto 时无法区分 int32 / int64 / enum / sint，界面同时给出多种解释，请按业务判断')
  return { fields, bytes: bytes.length, warnings, truncated }
}

/** 生成便于复制的纯文本树 */
export function renderTree(fields: WireField[], indent = 0): string {
  const pad = '  '.repeat(indent)
  return fields
    .map((field) => {
      const head = pad + '#' + field.field + ' [' + field.wireLabel + '] ' + field.value
      if (field.children) return head + '\n' + renderTree(field.children, indent + 1)
      return head + (field.alt ? '\n' + pad + '    ↳ ' + field.alt : '')
    })
    .join('\n')
}
