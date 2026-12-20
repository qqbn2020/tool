import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const DAY = 86400000
const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function MilestoneTrackerTool() {
  const [items, setItems] = useState('需求评审, 2027-01-10\n开发完成, 2027-02-15\n联调测试, 2027-03-01\n上线发布, 2027-03-20')
  const [startDate, setStartDate] = useState(fmt(new Date()))
  const toast = useToast()

  const result = useMemo(() => {
    const start = new Date(startDate + 'T00:00:00')
    if (Number.isNaN(start.getTime())) return { ok: false as const, error: '开始日期格式应为 YYYY-MM-DD' }
    const rows = items.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
      const parts = line.split(/[,，\t]/).map(s => s.trim())
      const name = parts[0]
      const dateText = parts[1] ?? ''
      const date = new Date(dateText + 'T00:00:00')
      if (!name || Number.isNaN(date.getTime())) return null
      const days = Math.round((date.getTime() - start.getTime()) / DAY)
      return { name, date: dateText, days, dateObj: date }
    })
    if (rows.some(r => r === null)) return { ok: false as const, error: '每行格式应为「节点名称, YYYY-MM-DD」' }
    const list = (rows as Array<{ name: string; date: string; days: number; dateObj: Date }>).sort((a, b) => a.days - b.days)
    const total = list[list.length - 1]?.days ?? 0
    return { ok: true as const, list, total, start }
  }, [items, startDate])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`里程碑追踪（基准日 ${startDate}，总周期 ${result.total} 天）`)
    lines.push('')
    for (const r of result.list) {
      const state = r.days < 0 ? '已过期' : r.days === 0 ? '今天' : `还有 ${r.days} 天`
      lines.push(`□ ${r.name} — ${r.date}（${state}）`)
    }
    return lines.join('\n')
  }, [result, startDate])

  return (
    <ToolLayout
      title="项目里程碑追踪"
      description="按节点与日期列出剩余天数、进度条，逾期项会标红，便于周会同步节奏。"
    >
      <Panel title="基准">
        <Field label="基准日期">
          <Input value={startDate} onChange={setStartDate} type="date" ariaLabel="基准日期" />
        </Field>
      </Panel>

      <Panel title="里程碑（每行一个）">
        <Field label="节点与日期" hint="格式：名称, YYYY-MM-DD">
          <TextBox value={items} onChange={setItems} rows={6} placeholder="需求评审, 2027-01-10" />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="进度">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.list.length} 个节点</span>
            <span className="chip mono">总周期 {result.total} 天</span>
            <span className="chip mono">{result.list.filter(r => r.days < 0).length} 个逾期</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>节点</th><th>日期</th><th>剩余</th><th>进度</th></tr>
            </thead>
            <tbody>
              {result.list.map(r => {
                const pct = result.total > 0 ? Math.max(0, Math.min(100, ((result.total - r.days) / result.total) * 100)) : 0
                return (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td className="mono">{r.date}</td>
                    <td className="mono" style={{ color: r.days < 0 ? 'var(--danger)' : undefined }}>{r.days < 0 ? `逾期 ${-r.days} 天` : `${r.days} 天`}</td>
                    <td>
                      <div style={{ background: 'var(--surface-3)', borderRadius: 4, height: 6, width: 120 }}>
                        <div style={{ width: `${pct}%`, height: 6, borderRadius: 4, background: r.days < 0 ? 'var(--danger)' : 'var(--accent)' }} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="清单文本"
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>按剩余天数自动排序，逾期节点标红，进度条表示「距基准日已消耗的周期比例」。</li>
          <li>建议每个节点明确交付物与验收人，否则里程碑会退化成日期清单。</li>
          <li>节点跨度建议不超过 4 周，长周期项目用滚动式里程碑更可控。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
