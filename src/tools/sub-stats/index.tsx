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


const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const chars = cues.reduce((s, c) => s + c.text.replace(/\s/g, '').length, 0)
      const last = cues[cues.length - 1]
      const duration = last.end - cues[0].start
      const cps = duration > 0 ? chars / duration : 0
      const maxCue = cues.reduce((a, b) => (b.end - b.start) > (a.end - a.start) ? b : a)
      return [
        '字幕条数：' + cues.length,
        '总字数：' + chars,
        '时间跨度：' + fmtTime(cues[0].start) + ' → ' + fmtTime(last.end) + '（' + duration.toFixed(1) + ' 秒）',
        '平均阅读速度：' + cps.toFixed(2) + ' 字/秒',
        '最长字幕：' + (maxCue.end - maxCue.start).toFixed(2) + ' 秒（第 ' + (cues.indexOf(maxCue) + 1) + ' 条）',
        '提示：一般阅读速度建议不超过 15 字/秒。',
      ].join('\n')
    }

export default function Tool() {
  return <TextTool description='统计字幕条数、总字数、时长与平均阅读速度。' placeholder='粘贴 SRT 字幕内容…' fields={fields} transform={transform} />
}
