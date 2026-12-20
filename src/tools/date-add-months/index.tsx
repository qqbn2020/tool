import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const WEEK = ['日', '一', '二', '三', '四', '五', '六']

export default function DateAddMonthsTool() {
  const [start, setStart] = useState(fmt(new Date()))
  const [months, setMonths] = useState('3')
  const [mode, setMode] = useState<'clamp' | 'overflow'>('clamp')
  const toast = useToast()

  const result = useMemo(() => {
    const base = new Date(`${start}T00:00:00`)
    const m = Math.round(Number(months))
    if (Number.isNaN(base.getTime())) return { ok: false as const, error: '起始日期格式应为 YYYY-MM-DD' }
    if (!Number.isFinite(m)) return { ok: false as const, error: '月数需为整数' }
    const d0 = base.getDate()
    const targetMonth = base.getMonth() + m
    const y = base.getFullYear() + Math.floor(targetMonth / 12)
    const mo = ((targetMonth % 12) + 12) % 12
    const lastDay = new Date(y, mo + 1, 0).getDate()
    const day = mode === 'clamp' ? Math.min(d0, lastDay) : d0
    const out = new Date(y, mo, day)
    const adjusted = mode === 'clamp' && day !== d0
    const diffDays = Math.round((out.getTime() - base.getTime()) / 86400000)
    const rows = [-12, -6, -3, -1, 0, 1, 3, 6, 12].map(k => {
      const tm = base.getMonth() + k
      const yy = base.getFullYear() + Math.floor(tm / 12)
      const mm = ((tm % 12) + 12) % 12
      const ld = new Date(yy, mm + 1, 0).getDate()
      const dd = mode === 'clamp' ? Math.min(d0, ld) : d0
      const dt = new Date(yy, mm, dd)
      return { label: `${k > 0 ? '+' : ''}${k} 月`, date: fmt(dt), week: WEEK[dt.getDay()], clamped: mode === 'clamp' && dd !== d0 }
    })
    return { ok: true as const, out: fmt(out), week: WEEK[out.getDay()], diffDays, adjusted, lastDay, rows, m }
  }, [start, months, mode])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`起始 ${start}，加减 ${result.m} 个月`)
    lines.push(`结果 ${result.out}（星期${result.week}），相差 ${result.diffDays} 天`)
    if (result.adjusted) lines.push(`注意：目标月只有 ${result.lastDay} 天，已自动取月末，避免溢出到下个月。`)
    lines.push('')
    lines.push('常见偏移对照：')
    for (const r of result.rows) lines.push(`  ${r.label}\t${r.date}\t星期${r.week}${r.clamped ? '（已取月末）' : ''}`)
    return lines.join('\n')
  }, [result, start])

  return (
    <ToolLayout
      title="按月加减日期"
      description="给日期加减整月，处理「1 月 31 日 + 1 月」的月末对齐问题，并列出常用偏移对照。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="起始日期">
            <Input value={start} onChange={setStart} type="date" ariaLabel="起始日期" />
          </Field>
          <Field label="加减月数" hint="正数向后，负数向前">
            <Input value={months} onChange={setMonths} type="number" step={1} ariaLabel="月数" />
          </Field>
          <Field label="月末处理">
            <Select
              value={mode}
              onChange={value => setMode(value as 'clamp' | 'overflow')}
              options={[
                { value: 'clamp', label: '取目标月最后一天（推荐）' },
                { value: 'overflow', label: '溢出到下个月（JS 默认行为）' },
              ]}
              ariaLabel="月末处理"
            />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.out}</span>
            <span className="chip mono">星期{result.week}</span>
            <span className="chip mono">{result.diffDays} 天</span>
            {result.adjusted && <span className="chip mono">已取月末</span>}
          </div>
          <table className="data-table">
            <thead><tr><th>偏移</th><th>日期</th><th>星期</th><th>备注</th></tr></thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.label}>
                  <td className="mono">{r.label}</td>
                  <td className="mono">{r.date}</td>
                  <td>{r.week}</td>
                  <td className="faint">{r.clamped ? '已取月末' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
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
        <ResultBox value={text} rows={13} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>JavaScript 的 `new Date(2027, 0, 31)` 设月份会溢出到 3 月 3 日，做订阅续费、账单日必须手动夹到月末。</li>
          <li>「取月末」是多数业务的口径：1 月 31 日 + 1 月 = 2 月 28 日（闰年 29 日）。</li>
          <li>计算月数差时同样要按「整月」口径，不能直接用天数除以 30。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
