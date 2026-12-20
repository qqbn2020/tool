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
const toVtt = (cues: Cue[]): string => 'WEBVTT\n\n' + cues.map((c, i) => (i + 1) + '\n' + fmtTime(c.start, '.') + ' --> ' + fmtTime(c.end, '.') + '\n' + c.text).join('\n\n')


const fields: TextToolProps['fields'] = [
  { key: 'dir', label: '转换方向', def: 's2v', options: [{"value":"s2v","label":"SRT → VTT"},{"value":"v2s","label":"VTT → SRT"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      return v.dir === 's2v' ? toVtt(cues) : toSrt(cues)
    }

export default function Tool() {
  return <TextTool description='在 SRT 与 WebVTT 字幕格式之间互相转换，自动处理时间轴格式。' placeholder='粘贴 SRT 或 VTT 字幕内容…' fields={fields} transform={transform} />
}
