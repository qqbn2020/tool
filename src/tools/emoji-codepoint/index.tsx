import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, TextBox } from '../../shared/components/Controls'

interface Row {
  glyph: string
  points: string
  utf8: string
  utf16: string
  bytes: number
  note: string
}

const ZWJ = 0x200d
const VS16 = 0xfe0f
const SKIN = [0x1f3fb, 0x1f3fc, 0x1f3fd, 0x1f3fe, 0x1f3ff]

const explain = (points: number[]): string => {
  if (points.length === 1) {
    const cp = points[0]
    if (cp >= 0x1f3fb && cp <= 0x1f3ff) return '肤色修饰符'
    if (cp === VS16) return '变体选择符 16（强制 emoji 呈现）'
    if (cp === 0xfe0e) return '变体选择符 15（强制文字呈现）'
    if (cp === 0x200d) return '零宽连接符 ZWJ'
    if (cp === 0x20e3) return '键帽组合符'
    if (cp >= 0x1f1e6 && cp <= 0x1f1ff) return '区域指示符（成对构成国旗）'
    if (cp >= 0x1f300) return 'emoji（补充平面，需代理对）'
    if (cp >= 0x2600 && cp <= 0x27bf) return '杂项符号 / 装饰符号'
    return '基本多文种平面字符'
  }
  const notes: string[] = []
  if (points.includes(ZWJ)) notes.push(`含 ${points.filter((p) => p === ZWJ).length} 个 ZWJ 连接`)
  if (points.includes(VS16)) notes.push('含变体选择符')
  if (points.some((p) => SKIN.includes(p))) notes.push('含肤色修饰符')
  if (points.filter((p) => p >= 0x1f1e6 && p <= 0x1f1ff).length === 2) notes.push('国旗（两个区域指示符）')
  if (points.some((p) => p === 0x20e3)) notes.push('键帽符号')
  return notes.join('，') || '组合字符'
}

const analyse = (source: string): Row[] => {
  const rows: Row[] = []
  const segments = Array.from(source.replace(/\r/g, ''))
  for (const glyph of segments) {
    if (glyph === '\n') {
      rows.push({ glyph: '↵', points: '—', utf8: '0A', utf16: '000A', bytes: 1, note: '换行' })
      continue
    }
    const points = Array.from(glyph).map((part) => part.codePointAt(0) ?? 0)
    const utf8 = Array.from(new TextEncoder().encode(glyph), (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')
    const units: string[] = []
    for (let i = 0; i < glyph.length; i += 1) units.push(glyph.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0'))
    rows.push({
      glyph,
      points: points.map((p) => `U+${p.toString(16).toUpperCase().padStart(4, '0')}`).join(' '),
      utf8,
      utf16: units.join(' '),
      bytes: new TextEncoder().encode(glyph).length,
      note: explain(points),
    })
  }
  return rows
}

export default function EmojiCodepointTool() {
  const [raw, setRaw] = useState('👨‍👩‍👧‍👦 👍🏽 🇨🇳 ❤️ 1️⃣ 中文 A😀')
  const rows = useMemo(() => analyse(raw), [raw])
  const totalBytes = rows.reduce((sum, row) => sum + row.bytes, 0)

  return (
    <ToolLayout title="Emoji 码点拆解" description="为什么一个 emoji 长度是 11？这里能看清 ZWJ 组合和代理对到底占了多少字节">
      <Panel title="输入">
        <Field label="字符或文本" hint="按视觉字符（字素）逐个拆解">
          <TextBox value={raw} onChange={setRaw} rows={3} placeholder="😀" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          {['😀', '👨‍👩‍👧‍👦', '👍🏽', '🇨🇳', '1️⃣', '❤️'].map((item) => (
            <button key={item} className="chip" onClick={() => setRaw(item)} style={{ fontSize: 16 }}>{item}</button>
          ))}
        </div>
      </Panel>

      <Panel title={`${rows.length} 个字符 · ${totalBytes} 字节`}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 70 }}>字符</th>
              <th style={{ width: 150 }}>码点</th>
              <th style={{ width: 150 }}>UTF-8</th>
              <th style={{ width: 120 }}>UTF-16</th>
              <th style={{ width: 60 }}>字节</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.points}-${index}`}>
                <td style={{ fontSize: 21 }}>{row.glyph}</td>
                <td className="mono" style={{ fontSize: 12.5, wordBreak: 'break-all' }}>{row.points}</td>
                <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>{row.utf8}</td>
                <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>{row.utf16}</td>
                <td className="mono">{row.bytes}</td>
                <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="小结">
        <ResultBox
          rows={3}
          value={`JS 里 text.length 数的是 UTF-16 码元：${raw.length}；真正的字符数（码点）是 ${Array.from(raw).reduce((sum, ch) => sum + Array.from(ch).length, 0)}；
视觉字符（字素）是 ${rows.length} 个，UTF-8 总计 ${totalBytes} 字节。
需要按「用户看到的字符」截断时，用 Array.from 或 Intl.Segmenter。`}
        />
      </Panel>
    </ToolLayout>
  )
}
