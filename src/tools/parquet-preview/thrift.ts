/**
 * Thrift Compact Protocol 最小读取器（足够读 Parquet 的 footer 与 page header）。
 * 只做「读」，不做写；未知字段按类型跳过，避免因新版字段导致解析失败。
 */

export type ThriftValue = number | bigint | string | boolean | Uint8Array | ThriftValue[] | ThriftStruct

export interface ThriftStruct {
  [fieldId: number]: ThriftValue
}

const T_TRUE = 1
const T_FALSE = 2
const T_BYTE = 3
const T_I16 = 4
const T_I32 = 5
const T_I64 = 6
const T_DOUBLE = 7
const T_BINARY = 8
const T_LIST = 9
const T_SET = 10
const T_MAP = 11
const T_STRUCT = 12

export class ThriftReader {
  private readonly view: DataView
  private readonly bytes: Uint8Array
  pos = 0

  constructor(bytes: Uint8Array, start = 0) {
    this.bytes = bytes
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    this.pos = start
  }

  private ensure(length: number) {
    if (this.pos + length > this.bytes.length) throw new Error('Parquet 元数据被截断（文件可能不完整）')
  }

  readByte(): number {
    this.ensure(1)
    return this.bytes[this.pos++]
  }

  readVarint(): number {
    let result = 0
    let shift = 0
    for (let i = 0; i < 10; i++) {
      const byte = this.readByte()
      result += (byte & 0x7f) * 2 ** shift
      if ((byte & 0x80) === 0) return result
      shift += 7
    }
    throw new Error('varint 过长，元数据可能损坏')
  }

  private readVarint64(): bigint {
    let result = 0n
    let shift = 0n
    for (let i = 0; i < 10; i++) {
      const byte = this.readByte()
      result |= BigInt(byte & 0x7f) << shift
      if ((byte & 0x80) === 0) return result
      shift += 7n
    }
    throw new Error('varint64 过长，元数据可能损坏')
  }

  private readZigZag(): number {
    const raw = this.readVarint()
    return (raw >>> 1) ^ -(raw & 1)
  }

  private readZigZag64(): number {
    const raw = this.readVarint64()
    const value = (raw >> 1n) ^ -(raw & 1n)
    if (value > 9007199254740991n || value < -9007199254740991n) return Number(value)
    return Number(value)
  }

  readBinary(): Uint8Array {
    const length = this.readVarint()
    this.ensure(length)
    const slice = this.bytes.subarray(this.pos, this.pos + length)
    this.pos += length
    return slice
  }

  private readDouble(): number {
    this.ensure(8)
    const value = this.view.getFloat64(this.pos, true)
    this.pos += 8
    return value
  }

  private readValue(type: number): ThriftValue {
    switch (type) {
      case T_TRUE:
        return true
      case T_FALSE:
        return false
      case T_BYTE:
        return this.readByte() << 24 >> 24
      case T_I16:
      case T_I32:
        return this.readZigZag()
      case T_I64:
        return this.readZigZag64()
      case T_DOUBLE:
        return this.readDouble()
      case T_BINARY:
        return this.readBinary()
      case T_LIST:
      case T_SET: {
        const header = this.readByte()
        let size = header >> 4
        const elementType = header & 0x0f
        if (size === 15) size = this.readVarint()
        const result: ThriftValue[] = []
        if (size < 0 || size > 5_000_000) throw new Error('Parquet 列表长度异常')
        for (let i = 0; i < size; i++) result.push(this.readValue(elementType))
        return result
      }
      case T_MAP: {
        const size = this.readVarint()
        if (size === 0) return []
        const types = this.readByte()
        const keyType = types >> 4
        const valueType = types & 0x0f
        const result: ThriftValue[] = []
        for (let i = 0; i < size; i++) {
          result.push([this.readValue(keyType), this.readValue(valueType)] as unknown as ThriftValue)
        }
        return result
      }
      case T_STRUCT:
        return this.readStruct()
      default:
        throw new Error(`未知的 Thrift 类型 ${type}`)
    }
  }

  readStruct(): ThriftStruct {
    const result: ThriftStruct = {}
    let lastFieldId = 0
    for (;;) {
      const header = this.readByte()
      if (header === 0) break
      const delta = header >> 4
      const type = header & 0x0f
      const fieldId = delta === 0 ? this.readZigZag() : lastFieldId + delta
      lastFieldId = fieldId
      result[fieldId] = this.readValue(type)
    }
    return result
  }
}

export const asStruct = (value: ThriftValue | undefined): ThriftStruct | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Uint8Array)
    ? (value as ThriftStruct)
    : undefined

export const asList = (value: ThriftValue | undefined): ThriftValue[] =>
  Array.isArray(value) ? (value as ThriftValue[]) : []

export const asNumber = (value: ThriftValue | undefined, fallback = 0): number =>
  typeof value === 'number' ? value : typeof value === 'bigint' ? Number(value) : fallback

export const asString = (value: ThriftValue | undefined): string => {
  if (typeof value === 'string') return value
  if (value instanceof Uint8Array) return new TextDecoder().decode(value)
  return ''
}
