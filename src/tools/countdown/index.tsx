import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const pad = (value: number): string => String(value).padStart(2, '0')
const toKey = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const parseKey = (text: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim())
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}
const dayDiff = (from: Date, to: Date): number => Math.round((to.getTime() - from.getTime()) / 86400000)

export default function CountdownTool() {
  const [today] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  })
  const [title, setTitle] = useState('项目上线')
  const [target, setTarget] = useState(() => toKey(new Date(today.getFullYear() + 1, 0, 1)))
  const [start, setStart] = useState(() => toKey(today))

  const result = useMemo(() => {
    const targetDate = parseKey(target)
    const startDate = parseKey(start)
    if (!targetDate) return { error: '目标日期格式需为 YYYY-MM-DD', rows: [] as [string, string][], headline: '' }
    const diff = dayDiff(today, targetDate)
    const rows: [string, string][] = [
      ['目标日期', `${target}（${WEEKDAYS[targetDate.getDay()]}）`],
      ['今天', `${toKey(today)}（${WEEKDAYS[today.getDay()]}）`],
      ['相差天数', `${diff > 0 ? '还有 ' : diff < 0 ? '已过 ' : '就是'} ${Math.abs(diff)} 天`],
      ['折合周数', `${Math.abs(diff / 7).toFixed(1)} 周`],
      ['折合自然月（约）', `${(Math.abs(diff) / 30.44).toFixed(1)} 个月`],
    ]
    const headline =
      diff > 0 ? `距「${title}」还有 ${diff} 天` : diff < 0 ? `「${title}」已过去 ${Math.abs(diff)} 天` : `「${title}」就是今天`

    if (startDate && dayDiff(startDate, targetDate) > 0) {
      const total = dayDiff(startDate, targetDate)
      const done = Math.max(0, Math.min(total, dayDiff(startDate, today)))
      const percent = (done / total) * 100
      rows.push(['起算日', toKey(startDate)])
      rows.push(['总跨度', `${total} 天`])
      rows.push(['已推进', `${done} 天`])
      rows.push(['完成度', `${percent.toFixed(2)}%`])
      rows.push(['剩余', `${total - done} 天`])
    } else if (startDate) {
      rows.push(['起算日校验', '起算日需早于目标日期才能计算进度'])
    }

    rows.push(['口径说明', '只按本地日历日计数，不区分时分秒；跨时区请以目标时区的自然日为准'])
    return { error: '', rows, headline }
  }, [target, start, today, title])

  const shift = (days: number) => {
    const base = parseKey(target) ?? today
    const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days)
    setTarget(toKey(next))
  }

  return (
    <ToolLayout title="倒计时与纪念日" description="目标日期距今多少天、进度走到哪儿，一次看清，正倒数都能用">
      <Panel
        title="设定"
        action={
          <div className="row" style={{ gap: 8 }}>
            <Button variant="ghost" onClick={() => setTarget(toKey(today))}>
              今天
            </Button>
            <Button variant="ghost" onClick={() => shift(-1)}>
              前一天
            </Button>
            <Button variant="ghost" onClick={() => shift(1)}>
              后一天
            </Button>
            <Button variant="ghost" onClick={() => setTarget(`${today.getFullYear() + 1}-01-01`)}>
              下个元旦
            </Button>
          </div>
        }
      >
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="事件名称" inline>
            <Input value={title} onChange={setTitle} placeholder="项目上线" ariaLabel="事件名称" />
          </Field>
          <Field label="目标日期" inline>
            <Input value={target} onChange={setTarget} type="date" ariaLabel="目标日期" />
          </Field>
          <Field label="起算日（算进度用，可留空）" inline>
            <Input value={start} onChange={setStart} type="date" ariaLabel="起算日" />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        {result.error ? (
          <p className="faint">{result.error}</p>
        ) : (
          <>
            <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>
              {result.headline}
            </div>
            <table className="data-table">
              <tbody>
                {result.rows.map(([label, cell]) => (
                  <tr key={label}>
                    <td style={{ width: 220 }}>{label}</td>
                    <td className="mono">{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {result.rows.some(([label]) => label === '完成度') && (
              <div style={{ marginTop: 12 }}>
                <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-3)', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: result.rows.find(([label]) => label === '完成度')?.[1] ?? '0%',
                      background: 'var(--accent)',
                      borderRadius: 999,
                    }}
                  />
                </div>
                <p className="faint" style={{ marginTop: 6 }}>
                  完成度 {result.rows.find(([label]) => label === '完成度')?.[1]}，剩余 {result.rows.find(([label]) => label === '剩余')?.[1]}；进度条按起算日到今天占总跨度的比例绘制。
                </p>
              </div>
            )}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
