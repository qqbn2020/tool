import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'

const fmtDuration = (minutes: number): string => {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 秒'
  const total = Math.round(minutes * 60)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const parts: string[] = []
  if (h) parts.push(`${h} 小时`)
  if (m) parts.push(`${m} 分`)
  if (s && !h) parts.push(`${s} 秒`)
  return parts.join(' ') || `${s} 秒`
}

export default function ReadingTimeTool() {
  const [raw, setRaw] = useState(
    '写作的难点从来不是把字写出来，而是把读者留到最后一行。\n这段是示例文本，用来演示阅读时长估算：中文字按每分钟 300 字默读、240 字朗读计算，英文按每分钟 220 词默读、150 词出声朗读。',
  )
  const [cjkSpeed, setCjkSpeed] = useState('300')
  const [enSpeed, setEnSpeed] = useState('220')
  const [speakCjk, setSpeakCjk] = useState('240')
  const [speakEn, setSpeakEn] = useState('150')

  const stats = useMemo(() => {
    const cjk = (raw.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) ?? []).length
    const words = (raw.replace(/[\u3400-\u4dbf\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9'’-]+/g) ?? []).length
    const letters = (raw.match(/[A-Za-z]/g) ?? []).length
    const digits = (raw.match(/\d/g) ?? []).length
    const paragraphs = raw.split(/\n\s*\n/).filter((p) => p.trim()).length
    const lines = raw ? raw.split(/\r?\n/).length : 0
    const chars = Array.from(raw.replace(/\s/g, '')).length
    const readMinutes = cjk / (Number(cjkSpeed) || 300) + words / (Number(enSpeed) || 220)
    const speakMinutes = cjk / (Number(speakCjk) || 240) + words / (Number(speakEn) || 150)
    const punctuation = (raw.match(/[，。！？；：、,.!?;:]/g) ?? []).length
    return { cjk, words, letters, digits, paragraphs, lines, chars, readMinutes, speakMinutes, punctuation }
  }, [raw, cjkSpeed, enSpeed, speakCjk, speakEn])

  return (
    <ToolLayout title="阅读与演讲时长" description="公众号篇幅够不够读、口播稿要不要删，先估个时间再动笔">
      <Panel title="输入">
        <Field label="正文" hint="混排会自动分开统计中文与英文">
          <TextBox value={raw} onChange={setRaw} rows={9} />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="中文默读（字/分）" inline>
            <Input value={cjkSpeed} onChange={setCjkSpeed} type="number" ariaLabel="中文默读速度" />
          </Field>
          <Field label="英文默读（词/分）" inline>
            <Input value={enSpeed} onChange={setEnSpeed} type="number" ariaLabel="英文默读速度" />
          </Field>
          <Field label="中文朗读（字/分）" inline>
            <Input value={speakCjk} onChange={setSpeakCjk} type="number" ariaLabel="中文朗读速度" />
          </Field>
          <Field label="英文朗读（词/分）" inline>
            <Input value={speakEn} onChange={setSpeakEn} type="number" ariaLabel="英文朗读速度" />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 160 }}>中文字数</td>
              <td className="mono">{stats.cjk.toLocaleString('en-US')}</td>
            </tr>
            <tr>
              <td>英文词数</td>
              <td className="mono">{stats.words.toLocaleString('en-US')}</td>
            </tr>
            <tr>
              <td>字符总数（不含空白）</td>
              <td className="mono">{stats.chars.toLocaleString('en-US')}</td>
            </tr>
            <tr>
              <td>段落 / 行</td>
              <td className="mono">{stats.paragraphs} / {stats.lines}</td>
            </tr>
            <tr>
              <td>标点符号</td>
              <td className="mono">{stats.punctuation}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>默读耗时</td>
              <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>{fmtDuration(stats.readMinutes)}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>朗读 / 口播耗时</td>
              <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>{fmtDuration(stats.speakMinutes)}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="提示">
        <ResultBox
          rows={3}
          value={`按默认速度：中文默读 300 字/分、英文 220 词/分；朗读中文 240 字/分、英文 150 词/分。
短视频口播通常更快（300–360 字/分），有声书更慢（200–220 字/分）。`}
        />
      </Panel>
    </ToolLayout>
  )
}
