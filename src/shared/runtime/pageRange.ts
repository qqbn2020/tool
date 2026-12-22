/** 页码范围解析：支持 "1-3,5"、"全部"、空值表示全部页；返回从 1 开始的页码数组 */
export function parsePageRange(input: string, total: number): number[] {
  const raw = input.trim()
  if (!raw || raw === '全部' || raw === 'all') return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set<number>()
  for (const part of raw.split(/[,，]/)) {
    const seg = part.trim()
    if (!seg) continue
    const range = seg.match(/^(\d+)\s*[-~]\s*(\d+)$/)
    if (range) {
      let start = Number(range[1])
      let end = Number(range[2])
      if (start > end) [start, end] = [end, start]
      if (start < 1 || end > total) throw new Error(`页码范围「${seg}」超出 1–${total}`)
      for (let p = start; p <= end; p++) pages.add(p)
    } else {
      const n = Number(seg)
      if (!Number.isInteger(n) || n < 1 || n > total) throw new Error(`页码「${seg}」超出 1–${total}`)
      pages.add(n)
    }
  }
  if (pages.size === 0) throw new Error('请填写至少一个页码')
  return [...pages].sort((a, b) => a - b)
}
