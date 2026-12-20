import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const DAY = 86400000

function parseDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

function fmt(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const week = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
  return `${year}-${month}-${day}（周${week}）`
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY)
}

const MILESTONES: { week: number; label: string }[] = [
  { week: 6, label: '首次 B 超，确认宫内孕与胎心' },
  { week: 11, label: 'NT 检查 + 早期唐筛（11–13⁺⁶ 周）' },
  { week: 16, label: '中期唐筛 / 无创 DNA' },
  { week: 20, label: '大排畸系统超声（20–24 周）' },
  { week: 24, label: '糖耐量试验（24–28 周）' },
  { week: 28, label: '进入孕晚期，开始数胎动' },
  { week: 32, label: '评估胎位与生长，产检加密至两周一次' },
  { week: 36, label: '每周产检 + 胎心监护' },
  { week: 37, label: '足月，随时可能临产' },
]

export default function DueDateTool() {
  const [lmp, setLmp] = useState('2026-06-01')
  const [cycle, setCycle] = useState('28')

  const result = useMemo(() => {
    const start = parseDate(lmp)
    if (!start) return { error: '请选择末次月经第一天的日期', rows: [] as { label: string; value: string }[] }
    const cycleDays = Math.max(20, Math.min(45, Number(cycle) || 28))
    // 内格勒法则：末次月经 + 280 天，再按周期长度与 28 天之差校正
    const adjust = cycleDays - 28
    const due = addDays(start, 280 + adjust)
    const today = new Date()
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const daysSince = Math.floor((todayMidnight.getTime() - start.getTime()) / DAY)
    const daysLeft = Math.floor((due.getTime() - todayMidnight.getTime()) / DAY)
    const gestationalDays = daysSince
    const weeks = Math.floor(gestationalDays / 7)
    const days = ((gestationalDays % 7) + 7) % 7

    const rows: { label: string; value: string }[] = [
      { label: '末次月经（LMP）', value: fmt(start) },
      { label: '周期长度', value: `${cycleDays} 天${adjust !== 0 ? `（相对 28 天校正 ${adjust > 0 ? '+' : ''}${adjust} 天）` : ''}` },
      { label: '预产期（EDC）', value: fmt(due) },
      { label: '当前孕周', value: daysSince < 0 ? '尚未开始（LMP 在未来）' : `${weeks} 周 ${days} 天（共 ${gestationalDays} 天）` },
      { label: '距预产期', value: daysLeft >= 0 ? `${daysLeft} 天` : `已超过 ${-daysLeft} 天` },
      { label: '受孕日估算', value: fmt(addDays(start, 14 + adjust)) },
      { label: '孕早期结束（13 周）', value: fmt(addDays(start, 13 * 7)) },
      { label: '孕中期结束（27 周）', value: fmt(addDays(start, 27 * 7 + 6)) },
      { label: '足月（37 周）', value: fmt(addDays(start, 37 * 7)) },
    ]
    return { error: '', rows, start, weeks, due }
  }, [lmp, cycle])

  const milestones = useMemo(() => {
    if (result.error || !result.start) return [] as { label: string; date: string; done: boolean }[]
    const today = new Date()
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    return MILESTONES.map((item) => {
      const date = addDays(result.start as Date, item.week * 7)
      return { label: `${item.week} 周 · ${item.label}`, date: fmt(date), done: date.getTime() < todayMidnight.getTime() }
    })
  }, [result])

  return (
    <ToolLayout
      title="预产期与孕周计算"
      description="内格勒法则（LMP + 280 天）再按周期长度校正，同时列出当前孕周与各阶段产检时间点"
    >
      <Panel title="基本信息">
        <div className="grid2">
          <Field label="末次月经第一天">
            <Input value={lmp} onChange={setLmp} type="date" />
          </Field>
          <Field label="月经周期（天）" hint="规律周期填 28，偏长偏短会顺延预产期">
            <Input value={cycle} onChange={setCycle} type="number" min={20} max={45} />
          </Field>
        </div>
      </Panel>

      {result.error ? (
        <Panel title="提示">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <table className="data-table">
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.label}>
                    <td style={{ width: 180 }}>{row.label}</td>
                    <td className="mono">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="产检节点">
            <table className="data-table">
              <thead>
                <tr>
                  <th>项目</th>
                  <th>对应日期</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {milestones.map((row) => (
                  <tr key={row.label}>
                    <td style={{ fontSize: 13 }}>{row.label}</td>
                    <td className="mono">{row.date}</td>
                    <td>{row.done ? <span className="faint">已过</span> : <span className="chip">待做</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="说明">
            <ResultBox
              rows={6}
              value={`预产期只是统计意义上的中位数：真正在预产期当天出生的只有约 5%，
37–42 周之间分娩都属正常。

计算方式：LMP + 280 天，并按 (周期 − 28) 天校正。
周期不规律或记不清 LMP 时，应以孕早期 B 超的孕囊/头臀长推算为准。

本工具仅做日期推算，不替代医生判断；用药、检查项目请遵医嘱。`}
            />
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
