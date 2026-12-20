import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const DAY = 86400000
const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function Sm2ReviewTool() {
  const [ease, setEase] = useState('2.5')
  const [reps, setReps] = useState('0')
  const [quality, setQuality] = useState<'0' | '3' | '4' | '5'>('4')
  const [startDate, setStartDate] = useState(fmt(new Date()))
  const toast = useToast()

  const result = useMemo(() => {
    const ef0 = Number(ease)
    const n0 = Math.max(0, Math.round(Number(reps)))
    const q = Number(quality)
    const start = new Date(startDate + 'T08:00:00')
    if (!Number.isFinite(ef0) || ef0 < 1.3) return { ok: false as const, error: '初始难度系数需 ≥ 1.3' }
    if (Number.isNaN(start.getTime())) return { ok: false as const, error: '起始日期格式应为 YYYY-MM-DD' }
    let ef = ef0
    let n = n0
    let interval = 0
    const rows: Array<{ step: number; date: string; interval: number; ef: number; n: number }> = []
    let cursor = start.getTime()
    for (let i = 0; i < 8; i++) {
      if (q < 3) {
        n = 0
        interval = 1
      } else {
        n += 1
        if (n === 1) interval = 1
        else if (n === 2) interval = 6
        else interval = Math.round(interval * ef)
      }
      ef = Math.max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
      cursor += interval * DAY
      rows.push({ step: i + 1, date: fmt(new Date(cursor)), interval, ef, n })
    }
    return { ok: true as const, rows, ef, q }
  }, [ease, reps, quality, startDate])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`评分质量 q = ${result.q}（0–2 重学，3 困难，4 良好，5 轻松）`)
    lines.push(`更新后难度系数 EF = ${result.ef.toFixed(3)}`)
    lines.push('')
    lines.push('未来复习安排（假设每次都评为同样质量）：')
    for (const r of result.rows) lines.push(`  第 ${r.step} 次：${r.date}，间隔 ${r.interval} 天，EF ${r.ef.toFixed(2)}`)
    lines.push('')
    lines.push('记忆强度估算：')
    lines.push(`  1 天后保留率约 ${(100 * Math.exp(-1 / Math.max(1, result.rows[0].interval))).toFixed(1)}%`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="间隔重复排期"
      description="按 SM-2 算法（SuperMemo 2）根据本次评分推算后续复习间隔与日期，可用于背单词、考证复习。"
    >
      <Panel title="当前状态">
        <div className="grid2">
          <Field label="当前难度系数 EF" hint="初始 2.5，范围 1.3–2.8">
            <Input value={ease} onChange={setEase} type="number" step={0.01} ariaLabel="难度系数" />
          </Field>
          <Field label="已连续答对次数">
            <Input value={reps} onChange={setReps} type="number" min={0} step={1} ariaLabel="连续次数" />
          </Field>
          <Field label="本次评分">
            <Segmented
              value={quality}
              onChange={value => setQuality(value as '0' | '3' | '4' | '5')}
              options={[
                { value: '0', label: '忘记 0' },
                { value: '3', label: '困难 3' },
                { value: '4', label: '良好 4' },
                { value: '5', label: '轻松 5' },
              ]}
            />
          </Field>
          <Field label="起始日期">
            <Input value={startDate} onChange={setStartDate} type="date" ariaLabel="起始日期" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="复习计划">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">EF {result.ef.toFixed(2)}</span>
            <span className="chip mono">下次 {result.rows[0].date}</span>
            <span className="chip mono">间隔 {result.rows[0].interval} 天</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>次序</th><th>日期</th><th>间隔（天）</th><th>EF</th></tr>
            </thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.step}>
                  <td className="mono">{r.step}</td>
                  <td className="mono">{r.date}</td>
                  <td className="mono">{r.interval}</td>
                  <td className="mono">{r.ef.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="计划文本"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>SM-2 规则：答对且次数为 1 → 1 天，2 → 6 天，之后按「上次间隔 × EF」递增；评分低于 3 则重置为 1 天。</li>
          <li>EF 更新：EF' = EF + (0.1 − (5−q)(0.08 + (5−q)·0.02))，最低 1.3。</li>
          <li>本工具假设后续每次评分相同，实际使用中每次复习后应重新计算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
