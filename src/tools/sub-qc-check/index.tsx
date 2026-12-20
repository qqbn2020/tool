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
      const issues = [] as any[]
      cues.forEach((c, i) => {
        const dur = c.end - c.start
        if (c.end < c.start) issues.push('第 ' + (i + 1) + ' 条：结束时间早于开始时间')
        if (!c.text.trim()) issues.push('第 ' + (i + 1) + ' 条：空字幕')
        if (dur > 0 && dur < 0.5) issues.push('第 ' + (i + 1) + ' 条：时长过短（' + dur.toFixed(2) + 's）')
        if (dur > 8) issues.push('第 ' + (i + 1) + ' 条：时长过长（' + dur.toFixed(1) + 's）')
        if (c.text.replace(/\s/g, '').length > 30) issues.push('第 ' + (i + 1) + ' 条：单行字数偏多')
        if (i > 0 && c.start < cues[i - 1].end) issues.push('第 ' + (i + 1) + ' 条：与上一条时间重叠')
      })
      if (!issues.length) return '检查通过：未发现明显质量问题（共 ' + cues.length + ' 条字幕）。'
      return '发现 ' + issues.length + ' 个问题：\n' + issues.join('\n')
    }

export default function Tool() {
  return <TextTool description='检查字幕重叠、时长过短/过长、空字幕等常见质量问题。' placeholder='粘贴 SRT 字幕内容…' fields={fields} transform={transform} />
}
