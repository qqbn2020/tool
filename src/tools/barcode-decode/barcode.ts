/** 一维条码解码：EAN-13 / EAN-8 / UPC-A / Code39（纯前端，逐行扫描游程） */

const L_PATTERNS = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
]
const G_PATTERNS = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
]
const R_PATTERNS = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
]
/** EAN-13 首位数字由左侧 6 位的奇偶排列决定 */
const PARITY_TABLE = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
]

/** Code39 标准 9 元素编码表，1 表示宽元素 */
const CODE39: Record<string, string> = {
  '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000', '4': '000110001',
  '5': '100110000', '6': '001110000', '7': '000100101', '8': '100100100', '9': '001100100',
  A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000',
  F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100',
  K: '100000011', L: '001000011', M: '101000010', N: '000010011', O: '100010010',
  P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110',
  U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000',
  Z: '011010000', '-': '010000101', '.': '110000100', ' ': '011000100', $: '010101000',
  '/': '010100010', '+': '010001010', '%': '000101010', '*': '010010100',
}
const CODE39_LOOKUP = new Map(Object.entries(CODE39).map(([char, bits]) => [bits, char]))

export interface Run {
  len: number
  dark: boolean
}

export interface DecodeResult {
  type: string
  value: string
  checksumOk: boolean
  rowRatio: number
}

/** 由灰度行生成游程 */
function rowToRuns(gray: Uint8Array, threshold: number): Run[] {
  const runs: Run[] = []
  let current = gray[0] < threshold
  let length = 1
  for (let i = 1; i < gray.length; i++) {
    const dark = gray[i] < threshold
    if (dark === current) length += 1
    else {
      runs.push({ len: length, dark: current })
      current = dark
      length = 1
    }
  }
  runs.push({ len: length, dark: current })
  return runs
}

/** 去掉两侧空白区，要求首尾都是黑条 */
function trimRuns(runs: Run[]): Run[] {
  let start = 0
  let end = runs.length
  while (start < end && !runs[start].dark) start += 1
  while (end > start && !runs[end - 1].dark) end -= 1
  return runs.slice(start, end)
}

/** 把游程按模块宽度采样成 0/1 位串 */
function runsToBits(runs: Run[], modules: number): string | null {
  if (runs.length < 10) return null
  const total = runs.reduce((sum, run) => sum + run.len, 0)
  const moduleWidth = total / modules
  if (moduleWidth < 0.6) return null
  const cum: number[] = [0]
  runs.forEach((run, index) => cum.push(cum[index] + run.len))
  let bits = ''
  for (let k = 0; k < modules; k++) {
    const pos = k * moduleWidth + moduleWidth / 2
    let index = 0
    while (index < runs.length - 1 && pos >= cum[index + 1]) index += 1
    bits += runs[index].dark ? '1' : '0'
  }
  return bits
}

function decodeEan(bits: string, modules: number, type: 'EAN-13' | 'EAN-8' | 'UPC-A'): string | null {
  if (bits.length !== modules) return null
  if (!bits.startsWith('101') || !bits.endsWith('101')) return null
  if (modules === 67) {
    if (bits.slice(31, 36) !== '01010') return null
    let digits = ''
    for (let i = 0; i < 4; i++) {
      const chunk = bits.slice(3 + i * 7, 10 + i * 7)
      const index = L_PATTERNS.indexOf(chunk)
      if (index < 0) return null
      digits += String(index)
    }
    for (let i = 0; i < 4; i++) {
      const chunk = bits.slice(36 + i * 7, 43 + i * 7)
      const index = R_PATTERNS.indexOf(chunk)
      if (index < 0) return null
      digits += String(index)
    }
    return digits
  }
  if (bits.slice(45, 50) !== '01010') return null
  let left = ''
  let parity = ''
  for (let i = 0; i < 6; i++) {
    const chunk = bits.slice(3 + i * 7, 10 + i * 7)
    const l = L_PATTERNS.indexOf(chunk)
    if (l >= 0) {
      left += String(l)
      parity += 'L'
      continue
    }
    const g = G_PATTERNS.indexOf(chunk)
    if (g < 0) return null
    left += String(g)
    parity += 'G'
  }
  let right = ''
  for (let i = 0; i < 6; i++) {
    const chunk = bits.slice(50 + i * 7, 57 + i * 7)
    const index = R_PATTERNS.indexOf(chunk)
    if (index < 0) return null
    right += String(index)
  }
  if (type === 'UPC-A') {
    // UPC-A 左侧全部为 L 编码
    if (parity !== 'LLLLLL') return null
    return left + right
  }
  const first = PARITY_TABLE.indexOf(parity)
  if (first < 0) return null
  return String(first) + left + right
}

function decodeCode39(runs: Run[]): string | null {
  // Code39：每字符 9 个元素 + 1 个窄间隔
  const widths = runs.map((run) => run.len)
  if (widths.length < 9) return null
  const min = Math.min(...widths)
  const max = Math.max(...widths)
  if (max / min < 1.6) return null
  const threshold = (min + max) / 2
  const elements = widths.map((width) => (width > threshold ? '1' : '0'))
  let chars = ''
  let i = 0
  while (i + 9 <= elements.length) {
    const pattern = elements.slice(i, i + 9).join('')
    const char = CODE39_LOOKUP.get(pattern)
    if (!char) {
      // 允许末尾不足一个字符时结束
      break
    }
    chars += char
    i += 10 // 跳过字符间窄间隔
  }
  if (chars.length < 3) return null
  if (!chars.startsWith('*') || !chars.endsWith('*')) return null
  return chars.slice(1, -1)
}

const eanChecksumOk = (digits: string): boolean => {
  if (!/^\d+$/.test(digits)) return false
  const numbers = digits.split('').map(Number)
  const check = numbers.pop() as number
  let sum = 0
  numbers.reverse().forEach((value, index) => {
    sum += value * (index % 2 === 0 ? 3 : 1)
  })
  return (10 - (sum % 10)) % 10 === check
}

/** 三点中值滤波，抹掉孤立噪点，避免一根杂色像素把游程切碎 */
function smoothRow(gray: Uint8Array, y: number, width: number): Uint8Array {
  const base = y * width
  const row = new Uint8Array(width)
  for (let x = 0; x < width; x++) {
    const a = gray[base + Math.max(0, x - 1)]
    const b = gray[base + x]
    const c = gray[base + Math.min(width - 1, x + 1)]
    row[x] = a > b ? (b > c ? b : a > c ? c : a) : b > c ? (a > c ? a : c) : b
  }
  return row
}

/** 扫描整张图，返回首个成功解码结果 */
export function decodeBarcode(data: Uint8ClampedArray, width: number, height: number): DecodeResult | null {
  const gray = new Uint8Array(width * height)
  let min = 255
  let max = 0
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const value = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114
    gray[i] = value
    if (value < min) min = value
    if (value > max) max = value
  }
  if (max - min < 40) return null
  const mid = (min + max) / 2
  const thresholds = [mid, (min + mid) / 2, (mid + max) / 2]

  const rowCount = 40
  const top = Math.floor(height * 0.2)
  const bottom = Math.max(top + 1, Math.floor(height * 0.8))
  for (let r = 0; r < rowCount; r++) {
    const y = Math.min(height - 1, top + Math.round(((bottom - top) * r) / (rowCount - 1)))
    const raw = gray.subarray(y * width, y * width + width)
    const smooth = smoothRow(gray, y, width)
    for (const row of [raw, smooth]) {
      for (const threshold of thresholds) {
        const runs = trimRuns(rowToRuns(row, threshold))
        if (runs.length < 20) continue

        for (const modules of [95, 67]) {
          const bits = runsToBits(runs, modules)
          if (!bits) continue
          for (const type of modules === 67 ? (['EAN-8'] as const) : (['EAN-13', 'UPC-A'] as const)) {
            const value = decodeEan(bits, modules, type)
            if (value) {
              return { type, value, checksumOk: eanChecksumOk(value), rowRatio: y / height }
            }
          }
        }

        const code39 = decodeCode39(runs)
        if (code39) return { type: 'Code39', value: code39, checksumOk: true, rowRatio: y / height }
      }
    }
  }
  return null
}
