/** 词频统计：中文用 Intl.Segmenter 分词，英文按空白与标点切分，过滤单字与停用词 */
const STOP = new Set(['的', '了', '是', '在', '和', '与', '也', '就', '都', '而', '及', '或', '其', '这', '那', '有', '我', '你', '他',
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'are', 'was', 'were', 'it', 'that', 'this', 'for', 'with', 'on', 'as', 'be', 'by', 'at', 'from'])

export type WordFreq = { word: string; count: number }

export function wordFrequencies(text: string, minLength = 2, maxWords = 60): WordFreq[] {
  const clean = text.replace(/[\u3000\s]+/g, ' ')
  const map = new Map<string, number>()

  const add = (w: string) => {
    const word = w.trim()
    if (!word) return
    if (word.length < minLength) return
    if (STOP.has(word.toLowerCase())) return
    if (/^[\d.,%:;!?\-–—'"“”‘’()（）[\]{}<>《》]+$/.test(word)) return
    map.set(word, (map.get(word) ?? 0) + 1)
  }

  const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('zh-CN', { granularity: 'word' })
    : null

  if (segmenter) {
    for (const seg of segmenter.segment(clean)) {
      const s = seg as { segment: string; isWordLike?: boolean }
      if (!s.isWordLike) continue
      add(s.segment)
    }
  }
  // 英文单词补充（中文分词会把连续英文切开的情况兜底）
  for (const m of clean.match(/[A-Za-z][A-Za-z'’\-]{1,}/g) ?? []) add(m)

  return [...map.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || b.word.length - a.word.length)
    .slice(0, maxWords)
}
