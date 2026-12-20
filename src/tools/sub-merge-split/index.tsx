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
  { key: 'mode', label: '处理方式', def: 'merge', options: [{"value":"merge","label":"合并相邻"},{"value":"split","label":"拆分过长"}] },
  { key: 'n', label: '阈值（合并间隔秒/拆分最大秒）', def: '0.5' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const n = Number(v.n) || 0.5
      if (v.mode === 'merge') {
        const out = [] as any[]
        for (const c of cues) {
          const last = out[out.length - 1]
          if (last && c.start - last.end <= n) {
            last.end = c.end
            last.text += '\n' + c.text
          } else out.push({ ...c })
        }
        return toSrt(out)
      }
      const out = [] as any[]
      for (const c of cues) {
        const dur = c.end - c.start
        if (dur <= n) { out.push(c); continue }
        const count = Math.ceil(dur / n)
        const step = dur / count
        const lines = c.text.split('\n')
        for (let i = 0; i < count; i++) {
          out.push({ index: 0, start: c.start + i * step, end: c.start + (i + 1) * step, text: lines[i] || lines[lines.length - 1] || c.text })
        }
      }
      return toSrt(out)
    }

export default function Tool() {
  return <TextTool description='把相邻短字幕合并，或把过长字幕按时长拆分。' placeholder='粘贴 SRT 字幕内容…' fields={fields} transform={transform} />
}
