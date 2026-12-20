import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const parseClock = (value: string): number | null => {
  const text = value.trim()
  if (!text) return null
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text)
  const parts = text.split(':').map(Number)
  if (parts.some((part) => !Number.isFinite(part))) return null
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  if (parts.length === 2) return parts[0] * 3600 + parts[1] * 60
  return null
}

const humanize = (seconds: number): string => {
  const total = Math.abs(seconds)
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = Number((total % 60).toFixed(3))
  const parts: string[] = []
  if (days) parts.push(`${days} 天`)
  if (hours) parts.push(`${hours} 小时`)
  if (minutes) parts.push(`${minutes} 分`)
  if (secs || parts.length === 0) parts.push(`${secs} 秒`)
  return parts.join(' ')
}

export default function DurationTool() {
  const [mode, setMode] = useState<'value' | 'diff'>('value')
  const [value, setValue] = useState('3600')
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('18:30')

  const { rows, error } = useMemo(() => {
    if (mode === 'diff') {
      const from = parseClock(start)
      const to = parseClock(end)
      if (from === null || to === null) return { rows: [] as [string, string][], error: '请填入 HH:MM 或 HH:MM:SS，也可直接填秒数' }
      let diff = to - from
      if (diff < 0) diff += 86400
      return {
        error: '',
        rows: [
          ['间隔', humanize(diff)],
          ['总秒数', `${Number(diff.toFixed(3))}`],
          ['总分钟', `${Number((diff / 60).toFixed(4))}`],
          ['总小时', `${Number((diff / 3600).toFixed(4))}`],
          ['跨天提示', to < from ? '结束时间早于开始，已按跨天计算' : '同日'],
          ['工作日占比（8 小时制）', `${Number(((diff / 28800) * 100).toFixed(1))}%`],
        ] as [string, string][],
      }
    }
    const seconds = parseClock(value)
    if (seconds === null) return { rows: [], error: '请输入秒数或 HH:MM:SS' }
    const total = Math.round(seconds * 1000) / 1000
    return {
      error: '',
      rows: [
        ['天时分秒', humanize(total)],
        ['总秒', `${total}`],
        ['分钟', `${Number((total / 60).toFixed(4))}`],
        ['小时', `${Number((total / 3600).toFixed(4))}`],
        ['天', `${Number((total / 86400).toFixed(4))}`],
        ['周', `${Number((total / 604800).toFixed(4))}`],
        ['毫秒', `${Number((total * 1000).toFixed(0))}`],
        ['HH:MM:SS', `${String(Math.floor(total / 3600)).padStart(2, '0')}:${String(Math.floor((total % 3600) / 60)).padStart(2, '0')}:${String(Number((total % 60).toFixed(3))).padStart(2, '0')}`],
      ] as [string, string][],
    }
  }, [mode, value, start, end])

  return (
    <ToolLayout title="时长换算" description="秒数与天时分秒互转，或算两个时间点的间隔">
      <Panel
        title="模式"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'value', label: '时长换算' },
              { value: 'diff', label: '时间点间隔' },
            ]}
          />
        }
      >
        {mode === 'value' ? (
          <Field label="输入秒数，或 HH:MM:SS / MM:SS">
            <Input value={value} onChange={setValue} placeholder="3600 或 01:00:00" ariaLabel="时长" />
          </Field>
        ) : (
          <div className="row" style={{ gap: 14 }}>
            <Field label="开始" inline>
              <Input value={start} onChange={setStart} placeholder="09:00" ariaLabel="开始时间" />
            </Field>
            <Field label="结束" inline>
              <Input value={end} onChange={setEnd} placeholder="18:30" ariaLabel="结束时间" />
            </Field>
          </div>
        )}
      </Panel>

      <Panel title="结果">
        {error ? (
          <p className="faint">{error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 200 }}>{label}</td>
                  <td className="mono">{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </ToolLayout>
  )
}
