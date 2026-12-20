import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented, Select } from '../../shared/components/Controls'

const PRESETS: { value: string; label: string; km: number }[] = [
  { value: '5', label: '5 公里', km: 5 },
  { value: '10', label: '10 公里', km: 10 },
  { value: '21.0975', label: '半程马拉松 21.0975 km', km: 21.0975 },
  { value: '42.195', label: '全程马拉松 42.195 km', km: 42.195 },
]

function formatPace(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—'
  const total = Math.round(seconds)
  const minute = Math.floor(total / 60)
  const second = total % 60
  return `${minute}'${String(second).padStart(2, '0')}"`
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—'
  const total = Math.round(seconds)
  const hour = Math.floor(total / 3600)
  const minute = Math.floor((total % 3600) / 60)
  const second = total % 60
  if (hour > 0) return `${hour}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
  return `${minute}:${String(second).padStart(2, '0')}`
}

export default function PaceCalcTool() {
  const [mode, setMode] = useState<'pace' | 'time'>('pace')
  const [distance, setDistance] = useState('10')
  const [hours, setHours] = useState('0')
  const [minutes, setMinutes] = useState('50')
  const [seconds, setSeconds] = useState('0')
  const [paceMin, setPaceMin] = useState('5')
  const [paceSec, setPaceSec] = useState('0')

  const km = Number(distance)
  const totalSeconds = (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60 + (Number(seconds) || 0)
  const paceSeconds = (Number(paceMin) || 0) * 60 + (Number(paceSec) || 0)

  const result = useMemo(() => {
    if (!(km > 0)) return { error: '距离要大于 0', paceSec: 0, totalSec: 0, speed: 0 }
    if (mode === 'pace') {
      if (!(totalSeconds > 0)) return { error: '用时要大于 0', paceSec: 0, totalSec: 0, speed: 0 }
      const perKm = totalSeconds / km
      return { error: '', paceSec: perKm, totalSec: totalSeconds, speed: 3600 / perKm }
    }
    if (!(paceSeconds > 0)) return { error: '配速要大于 0', paceSec: 0, totalSec: 0, speed: 0 }
    return { error: '', paceSec: paceSeconds, totalSec: paceSeconds * km, speed: 3600 / paceSeconds }
  }, [mode, km, totalSeconds, paceSeconds])

  const splits = useMemo(() => {
    if (result.error) return [] as { label: string; time: string; at: string }[]
    const rows: { label: string; time: string; at: string }[] = []
    const step = km > 25 ? 5 : 1
    let covered = 0
    while (covered < km - 1e-9 && rows.length < 20) {
      const next = Math.min(km, covered + step)
      rows.push({
        label: `${covered}–${Number.isInteger(next) ? next : next.toFixed(2)} km`,
        time: formatDuration((next - covered) * result.paceSec),
        at: formatDuration(next * result.paceSec),
      })
      covered = next
    }
    return rows
  }, [km, result.error, result.paceSec])

  return (
    <ToolLayout
      title="跑步配速计算"
      description="配速 = 总时间 ÷ 距离，反过来也能由目标配速推算完赛时间，附分段配速表"
    >
      <Panel title="模式与距离">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'pace', label: '已知时间求配速' },
            { value: 'time', label: '已知配速求时间' },
          ]}
        />
        <div style={{ marginTop: 12 }} className="grid2">
          <Field label="常用距离">
            <Select
              value={PRESETS.some((item) => item.value === distance) ? distance : 'custom'}
              onChange={(value) => {
                if (value !== 'custom') setDistance(value)
              }}
              options={[
                ...PRESETS.map((item) => ({ value: item.value, label: item.label })),
                { value: 'custom', label: '自定义（在下面填）' },
              ]}
            />
          </Field>
          <Field label="距离 (km)">
            <Input value={distance} onChange={setDistance} type="number" min={0.1} step={0.1} />
          </Field>
        </div>
        {mode === 'pace' ? (
          <div className="grid2">
            <Field label="用时（时 / 分 / 秒）">
              <div style={{ display: 'flex', gap: 6 }}>
                <Input value={hours} onChange={setHours} type="number" min={0} placeholder="时" />
                <Input value={minutes} onChange={setMinutes} type="number" min={0} placeholder="分" />
                <Input value={seconds} onChange={setSeconds} type="number" min={0} placeholder="秒" />
              </div>
            </Field>
            <Field label="换算结果" hint="平均配速 / 平均时速">
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                {result.error ? (
                  <span className="chip" style={{ color: 'var(--danger)' }}>{result.error}</span>
                ) : (
                  <>
                    <span className="chip-ok chip">{formatPace(result.paceSec)} / km</span>
                    <span className="chip">{result.speed.toFixed(2)} km/h</span>
                  </>
                )}
              </div>
            </Field>
          </div>
        ) : (
          <div className="grid2">
            <Field label="目标配速（分 / 秒 每公里）">
              <div style={{ display: 'flex', gap: 6 }}>
                <Input value={paceMin} onChange={setPaceMin} type="number" min={0} placeholder="分" />
                <Input value={paceSec} onChange={setPaceSec} type="number" min={0} placeholder="秒" />
              </div>
            </Field>
            <Field label="预计完赛时间">
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                {result.error ? (
                  <span className="chip" style={{ color: 'var(--danger)' }}>{result.error}</span>
                ) : (
                  <>
                    <span className="chip-ok chip">{formatDuration(result.totalSec)}</span>
                    <span className="chip">{result.speed.toFixed(2)} km/h</span>
                  </>
                )}
              </div>
            </Field>
          </div>
        )}
      </Panel>

      {splits.length > 0 && (
        <Panel title="分段配速表" action={<span className="chip">{formatPace(result.paceSec)} / km</span>}>
          <table className="data-table">
            <thead>
              <tr>
                <th>分段</th>
                <th>该段用时</th>
                <th>累计时间</th>
              </tr>
            </thead>
            <tbody>
              {splits.map((row) => (
                <tr key={row.label}>
                  <td className="mono">{row.label}</td>
                  <td className="mono">{row.time}</td>
                  <td className="mono">{row.at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
