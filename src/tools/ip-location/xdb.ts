/**
 * ip2region xdb 查询器（浏览器内存版）
 *
 * 数据来自 github.com/lionsoul2014/ip2region，Apache-2.0。
 * 查询算法按官方 binding/javascript 实现移植到 DataView，行为已与官方实现逐条比对。
 * 当前打包的 ip2region_v4.xdb 只含 IPv4；IPv6 库约 35 MB，未打包。
 */

const HEADER_LENGTH = 256
const VECTOR_INDEX_SIZE = 8
const VECTOR_INDEX_BYTES = 256 * 256 * VECTOR_INDEX_SIZE
const IPV4_INDEX_SIZE = 14

const DB_URL = `${import.meta.env.BASE_URL}ip2region_v4.xdb`

let dbPromise: Promise<DataView> | null = null

/** 首次调用时抓取 xdb 静态文件，之后复用同一个 ArrayBuffer；抓取失败会重置以便重试 */
export function loadIpDatabase(): Promise<DataView> {
  if (!dbPromise) {
    dbPromise = fetch(DB_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`离线数据库加载失败（HTTP ${response.status}）`)
        return response.arrayBuffer()
      })
      .then((buffer) => {
        const view = new DataView(buffer)
        if (view.byteLength < HEADER_LENGTH + VECTOR_INDEX_BYTES) {
          throw new Error('离线数据库文件不完整')
        }
        const structureVersion = view.getUint16(0, true)
        const ipVersion = view.getUint16(16, true)
        if (structureVersion !== 3 || ipVersion !== 4) {
          throw new Error('离线数据库版本不匹配，请更新 ip2region_v4.xdb')
        }
        return view
      })
      .catch((error: unknown) => {
        dbPromise = null
        throw error
      })
  }
  return dbPromise
}

/** 严格解析点分十进制 IPv4，返回大端字节序 */
export function parseIpv4(input: string): Uint8Array {
  const text = input.trim()
  const parts = text.split('.')
  if (parts.length !== 4) throw new Error('IPv4 必须是四段点分十进制')
  const bytes = new Uint8Array(4)
  for (let i = 0; i < 4; i++) {
    const part = parts[i]
    if (!/^\d{1,3}$/.test(part)) throw new Error(`无效的 IPv4 段：${part || '(空)'}`)
    const value = Number(part)
    if (value > 255) throw new Error(`IPv4 每段须在 0–255：${part}`)
    bytes[i] = value
  }
  return bytes
}

export interface IpLocation {
  country: string
  province: string
  city: string
  isp: string
  countryCode: string
  /** 原始记录：国家|省份|城市|运营商|国家代码 */
  raw: string
}

const clean = (value: string): string => {
  const trimmed = value.trim()
  return trimmed === '0' ? '' : trimmed
}

/** 在已加载的 xdb 中查询一个 IPv4 地址 */
export function searchIpv4(view: DataView, input: string): IpLocation {
  const bytes = parseIpv4(input)

  // 一级向量索引：第一段的 256 × 第二段的 256 项，每项 8 字节（起止指针）
  const vectorOffset = HEADER_LENGTH + (bytes[0] * 256 + bytes[1]) * VECTOR_INDEX_SIZE
  const startPtr = view.getUint32(vectorOffset, true)
  const endPtr = view.getUint32(vectorOffset + 4, true)
  if (startPtr === 0 || endPtr === 0) return emptyLocation()

  // xdb 里的地址按小端存储，输入按大端解析，比较时反向对齐
  const compare = (offset: number): number => {
    for (let i = 0; i < 4; i++) {
      const left = bytes[i]
      const right = view.getUint8(offset + 3 - i)
      if (left !== right) return left < right ? -1 : 1
    }
    return 0
  }

  let low = 0
  let high = (endPtr - startPtr) / IPV4_INDEX_SIZE - 1
  let dataLength = 0
  let dataPtr = 0
  while (low <= high) {
    const middle = (low + high) >> 1
    const indexPtr = startPtr + middle * IPV4_INDEX_SIZE
    if (compare(indexPtr) < 0) {
      high = middle - 1
    } else if (compare(indexPtr + 4) > 0) {
      low = middle + 1
    } else {
      dataLength = view.getUint16(indexPtr + 8, true)
      dataPtr = view.getUint32(indexPtr + 10, true)
      break
    }
  }
  if (dataLength === 0) return emptyLocation()

  const raw = new TextDecoder('utf-8').decode(new Uint8Array(view.buffer, dataPtr, dataLength))
  const [country = '', province = '', city = '', isp = '', countryCode = ''] = raw.split('|')
  return {
    country: clean(country),
    province: clean(province),
    city: clean(city),
    isp: clean(isp),
    countryCode: clean(countryCode),
    raw,
  }
}

const emptyLocation = (): IpLocation => ({
  country: '',
  province: '',
  city: '',
  isp: '',
  countryCode: '',
  raw: '',
})
