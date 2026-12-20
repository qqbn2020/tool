// 第七批：字幕与视频辅助工具（分类14）
// helper 用 String.raw，transform 为真实函数（toString 提取），两处反斜杠均写单份
const C = '#8b5cf6'

const helpers = String.raw`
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
`

export const tools = [
  { id: 'sub-srt-vtt', name: 'SRT/VTT 互转器', category: '音视频', icon: 'file', color: C,
    description: '在 SRT 与 WebVTT 字幕格式之间互相转换，自动处理时间轴格式。', keywords: ['SRT', 'VTT', '字幕', '格式转换'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 或 VTT 字幕内容…',
    fields: [{ key: 'dir', label: '转换方向', def: 's2v', options: [{ value: 's2v', label: 'SRT → VTT' }, { value: 'v2s', label: 'VTT → SRT' }] }],
    transform: (text, v) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      return v.dir === 's2v' ? toVtt(cues) : toSrt(cues)
    } },

  { id: 'sub-time-shift', name: '字幕时间轴偏移器', category: '音视频', icon: 'clock', color: C,
    description: '整体提前或延后字幕时间轴，支持毫秒级微调。', keywords: ['字幕', '时间轴', '偏移', '同步'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    fields: [{ key: 'ms', label: '偏移毫秒（正数延后/负数提前）', def: '500' }],
    transform: (text, v) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const d = Number(v.ms) || 0
      return toSrt(cues.map((c) => ({ ...c, start: Math.max(0, c.start + d / 1000), end: Math.max(0, c.end + d / 1000) })))
    } },

  { id: 'sub-merge-split', name: '字幕合并拆分器', category: '音视频', icon: 'layers', color: C,
    description: '把相邻短字幕合并，或把过长字幕按时长拆分。', keywords: ['字幕', '合并', '拆分', '时间轴'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    fields: [
      { key: 'mode', label: '处理方式', def: 'merge', options: [{ value: 'merge', label: '合并相邻' }, { value: 'split', label: '拆分过长' }] },
      { key: 'n', label: '阈值（合并间隔秒/拆分最大秒）', def: '0.5' },
    ],
    transform: (text, v) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const n = Number(v.n) || 0.5
      if (v.mode === 'merge') {
        const out = []
        for (const c of cues) {
          const last = out[out.length - 1]
          if (last && c.start - last.end <= n) {
            last.end = c.end
            last.text += '\n' + c.text
          } else out.push({ ...c })
        }
        return toSrt(out)
      }
      const out = []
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
    } },

  { id: 'sub-line-width', name: '字幕行宽整理器', category: '音视频', icon: 'list', color: C,
    description: '按指定字数重排字幕换行，让每行长度更整齐。', keywords: ['字幕', '行宽', '换行', '整理'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    fields: [{ key: 'n', label: '每行最大字数', def: '16' }],
    transform: (text, v) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const n = Number(v.n) || 16
      return toSrt(cues.map((c) => {
        const clean = c.text.replace(/\s+/g, ' ').trim()
        const lines = []
        for (let i = 0; i < clean.length; i += n) lines.push(clean.slice(i, i + n))
        return { ...c, text: lines.join('\n') }
      }))
    } },

  { id: 'sub-strip-punct', name: '字幕去标点器', category: '音视频', icon: 'font', color: C,
    description: '批量去除字幕中的中英文标点符号。', keywords: ['字幕', '标点', '清理'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    transform: (text) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      return toSrt(cues.map((c) => ({ ...c, text: c.text.replace(/[，。！？、；：""''（）《》〈〉,.;:!?"'()\[\]{}—…]/g, '') })))
    } },

  { id: 'sub-bilingual', name: '字幕双语对照器', category: '音视频', icon: 'exchange', color: C,
    description: '把两条轨道字幕按时间合并为双语对照字幕。用一行 === 分隔两条轨道。', keywords: ['双语', '字幕', '对照', '合并'], kind: 'text', helpers,
    placeholder: '第一条轨道字幕…\n===\n第二条轨道字幕…',
    fields: [{ key: 'order', label: '显示顺序', def: 'zh-en', options: [{ value: 'zh-en', label: '上行第一轨 / 下行第二轨' }, { value: 'en-zh', label: '上行第二轨 / 下行第一轨' }] }],
    transform: (text, v) => {
      const parts = text.split(/\n?={3,}\n?/)
      if (parts.length < 2) return '请用一行 === 分隔两条字幕轨道'
      const a = parseSub(parts[0])
      const b = parseSub(parts[1])
      const out = []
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
    } },

  { id: 'sub-extract-text', name: '字幕文本提取器', category: '音视频', icon: 'file', color: C,
    description: '从字幕中提取纯文本台词，去除时间轴与序号。', keywords: ['字幕', '文本', '提取', '台词'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    transform: (text) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      return cues.map((c) => c.text).join('\n')
    } },

  { id: 'sub-text-to-srt', name: '文本转字幕器', category: '音视频', icon: 'wand', color: C,
    description: '把逐行文本按固定时长生成 SRT 字幕。', keywords: ['文本', '字幕', 'SRT', '生成'], kind: 'text', helpers,
    placeholder: '每行一句台词…',
    fields: [
      { key: 'dur', label: '每句时长（秒）', def: '3' },
      { key: 'gap', label: '句间间隔（秒）', def: '0.3' },
    ],
    transform: (text, v) => {
      const lines = text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x)
      if (!lines.length) return '未输入文本'
      const dur = Number(v.dur) || 3, gap = Number(v.gap) || 0
      let t = 0
      const cues = []
      for (const line of lines) {
        cues.push({ index: 0, start: t, end: t + dur, text: line })
        t += dur + gap
      }
      return toSrt(cues)
    } },

  { id: 'sub-stats', name: '字幕字符统计器', category: '音视频', icon: 'chart', color: C,
    description: '统计字幕条数、总字数、时长与平均阅读速度。', keywords: ['字幕', '统计', '字数', '时长'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    transform: (text) => {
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
    } },

  { id: 'sub-qc-check', name: '字幕质量检查器', category: '音视频', icon: 'shield', color: C,
    description: '检查字幕重叠、时长过短/过长、空字幕等常见质量问题。', keywords: ['字幕', '质量', '检查', '纠错'], kind: 'text', helpers,
    placeholder: '粘贴 SRT 字幕内容…',
    transform: (text) => {
      const cues = parseSub(text)
      if (!cues.length) return '未识别到字幕内容'
      const issues = []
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
    } },
]
