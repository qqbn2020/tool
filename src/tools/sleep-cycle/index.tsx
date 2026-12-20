import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

type Mode = 'wake' | 'bed'

const CYCLE = 90
const FALL_ASLEEP = 15

const pad = (value: number) => String(value).padStart(2, '0')

const fmt = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`

export default function SleepCycleTool() {
  const [mode, setMode] = useState<Mode>('wake')
  const [time, setTime] = useState('07:00')
  const [latency, setLatency] = useState(String(FALL_ASLEEP))

  const out = useMemo(() => {
    const match = time.match(/^(\d{1,2}):(\d{2})$/)
    if (!match) return { error: '时间格式如 07:00', rows: [] as { cycles: number; target: string; total: string }[], text: '' }
    const hour = Number(match[1])
    const minute = Number(match[2])
    if (hour > 23 || minute > 59) return { error: '时间超出范围', rows: [], text: '' }
    const wait = Math.max(0, Number(latency) || 0)
    const base = new Date(2000, 0, 1, hour, minute, 0)
    const rows = [6, 5, 4, 3].map((cycles) => {
      const offset = cycles * CYCLE + wait
      const target = new Date(base.getTime() + (mode === 'wake' ? -offset : offset) * 60000)
      const hours = (cycles * CYCLE) / 60
      return { cycles, target: `${fmt(target)}${mode === 'wake' ? ' 入睡' : ' 起床'}`, total: `${hours} 小时` }
    })
    return {
      error: '',
      rows,
      text: `${mode === 'wake' ? '想在' : '在'} ${time} ${mode === 'wake' ? '起床，可以在这几个时间入睡：' : '上床，建议在以下时间起床：'}
${rows.map((row) => `  ${row.cycles} 个周期（${row.total}）→ ${row.target}`).join('\n')}

说明：一个周期约 90 分钟（浅睡 → 深睡 → REM），已预留 ${wait} 分钟入睡时间。
在周期结束时醒来，比在深睡期被打断更不容易头晕。`,
    }
  }, [latency, mode, time])

  return (
    <ToolLayout title="睡眠周期计算" description="睡眠以 90 分钟为一个周期；在周期交界处醒来最轻松，所以「睡够 4~6 个整周期」比睡满 8 小时更实用">
      <Panel title="计算方式">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'wake', label: '已知起床时间' },
              { value: 'bed', label: '已知入睡时间' },
            ]}
          />
          <Field label={mode === 'wake' ? '起床时间' : '上床时间'} inline>
            <Input value={time} onChange={setTime} ariaLabel="时间" style={{ width: 120 }} placeholder="07:00" />
          </Field>
          <Field label="入睡耗时（分钟）" inline hint="躺下到睡着的平均时间">
            <Input value={latency} onChange={setLatency} type="number" min={0} max={90} step={5} ariaLabel="入睡耗时" style={{ width: 130 }} />
          </Field>
        </div>
      </Panel>

      <Panel title={mode === 'wake' ? '推荐入睡时间' : '推荐起床时间'}>
        {out.error ? (
          <p className="faint">{out.error}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 160 }}>周期数</th>
                <th style={{ width: 200 }}>纯睡眠时长</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              {out.rows.map((row) => (
                <tr key={row.cycles}>
                  <td className="mono">{row.cycles} 个周期</td>
                  <td className="mono">{row.total}</td>
                  <td className="mono" style={{ fontWeight: 600 }}>{row.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          成年人通常 4–6 个周期（6–9 小时）；深睡集中在前半夜，熬夜补觉补不回深睡，尽量固定起床时间。
        </p>
      </Panel>

      <Panel title="纯文本">
        <ResultBox value={out.text || '—'} rows={10} />
      </Panel>
    </ToolLayout>
  )
}
