import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'


// === 字幕公共函数 ===
type Cue = { index: number; start: number; end: number; text: string }
const parseTime = (s: string): number => {
  const m = s.trim().match(/(\d{1,3}):(\d{2}):(\d{2})[,.](\d{1,3})/)
  if (!m) return 0
  return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / Math.pow(10, m[4].length)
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
      return cues.map((c) => c.text).join('\n')
    }

export default function Tool() {
  return <TextTool description='从字幕中提取纯文本台词，去除时间轴与序号。' placeholder='粘贴 SRT 字幕内容…' fields={fields} transform={transform} />
}
