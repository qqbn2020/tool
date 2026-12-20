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
  { key: 'ms', label: '偏移毫秒（正数延后/负数提前）', def: '500' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const d = Number(v.ms) || 0
      return toSrt(cues.map((c) => ({ ...c, start: Math.max(0, c.start + d / 1000), end: Math.max(0, c.end + d / 1000) })))
    }

export default function Tool() {
  return <TextTool description='整体提前或延后字幕时间轴，支持毫秒级微调。' placeholder='粘贴 SRT 字幕内容…' fields={fields} transform={transform} />
}
