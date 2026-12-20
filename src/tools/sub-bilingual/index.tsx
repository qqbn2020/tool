import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'


// === 字幕公共函数 ===
type Cue = { index: number; start: number; end: number; text: string }
const parseTime = (s: string): number => {
  const m = s.trim().match(/(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/)
  if (!m) return 0
  return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / Math.pow(10, m[4].length)
}
const fmtTime = (sec: number, sep = ','): string => {
  if (!Number.isFinite(sec) || sec < 0) sec = 0
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const ms = Math.round((sec - Math.floor(sec)) * 1000)
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + sep + String(ms).padStart(3, '0')
}
const parseSub = (text: string): Cue[] => {
  const blocks = text.replace(/\r/g, '').replace(/^WEBVTT[^\n]*\n?/, '').split(/\n\s*\n/).filter((b) => b.trim())
  const cues: Cue[] = []
  let idx = 0
  for (const block of blocks) {
    const lines = block.split('\n').filter((l) => l.trim() !== '')
    if (!lines.length) continue
    const timeLine = lines.findIndex((l) => l.includes('-->'))
    if (timeLine < 0) continue
    const parts = lines[timeLine].split('-->')
    if (parts.length < 2) continue
    idx++
    cues.push({
      index: idx,
      start: parseTime(parts[0]),
      end: parseTime(parts[1].trim().split(/\s/)[0]),
      text: lines.slice(timeLine + 1).join('\n'),
    })
  }
  return cues
}
const toSrt = (cues: Cue[]): string => cues.map((c, i) => (i + 1) + '\n' + fmtTime(c.start) + ' --> ' + fmtTime(c.end) + '\n' + c.text).join('\n\n')


const fields: TextToolProps['fields'] = [
  { key: 'order', label: '显示顺序', def: 'zh-en', options: [{"value":"zh-en","label":"上行第一轨 / 下行第二轨"},{"value":"en-zh","label":"上行第二轨 / 下行第一轨"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const parts = text.split(/\n?={3,}\n?/)
      if (parts.length < 2) return '请用一行 === 分隔两条字幕轨道'
      const a = parseSub(parts[0])
      const b = parseSub(parts[1])
      const out = [] as any[]
      let i = 0, j = 0
      while (i < a.length || j < b.length) {
        const ca = a[i], cb = b[j]
        if (!ca) { out.push({ index: 0, start: cb.start, end: cb.end, text: cb.text }); j++; continue }
        if (!cb) { out.push({ index: 0, start: ca.start, end: ca.end, text: ca.text }); i++; continue }
        const start = Math.min(ca.start, cb.start)
        const end = Math.max(ca.end, cb.end)
        const first = v.order === 'zh-en' ? ca.text : cb.text
        const second = v.order === 'zh-en' ? cb.text : ca.text
        out.push({ index: 0, start, end, text: first + '\n' + second })
        if (ca.start <= cb.start) i++; else j++
      }
      return toSrt(out)
    }

export default function Tool() {
  return <TextTool description='把两条轨道字幕按时间合并为双语对照字幕。用一行 === 分隔两条轨道。' placeholder='第一条轨道字幕…\n===\n第二条轨道字幕…' fields={fields} transform={transform} />
}
