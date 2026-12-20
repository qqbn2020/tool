import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'


// === 字幕公共函数 ===
type Cue = { index: number; start: number; end: number; text: string }
const fmtTime = (sec: number, sep = ','): string => {
  if (!Number.isFinite(sec) || sec < 0) sec = 0
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const ms = Math.round((sec - Math.floor(sec)) * 1000)
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + sep + String(ms).padStart(3, '0')
}
const toSrt = (cues: Cue[]): string => cues.map((c, i) => (i + 1) + '\n' + fmtTime(c.start) + ' --> ' + fmtTime(c.end) + '\n' + c.text).join('\n\n')


const fields: TextToolProps['fields'] = [
  { key: 'dur', label: '每句时长（秒）', def: '3' },
  { key: 'gap', label: '句间间隔（秒）', def: '0.3' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x)
      if (!lines.length) return '未输入文本'
      const dur = Number(v.dur) || 3, gap = Number(v.gap) || 0
      let t = 0
      const cues = [] as any[]
      for (const line of lines) {
        cues.push({ index: 0, start: t, end: t + dur, text: line })
        t += dur + gap
      }
      return toSrt(cues)
    }

export default function Tool() {
  return <TextTool description='把逐行文本按固定时长生成 SRT 字幕。' placeholder='每行一句台词…' fields={fields} transform={transform} />
}
