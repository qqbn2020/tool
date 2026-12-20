import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const ZONES = [
  { name: 'Z1 恢复区', from: 0.5, to: 0.6, feel: '非常轻松，可以唱歌', use: '热身、恢复、久坐后活动' },
  { name: 'Z2 有氧区', from: 0.6, to: 0.7, feel: '轻松，能整句聊天', use: '打基础、燃脂效率最高' },
  { name: 'Z3 节奏区', from: 0.7, to: 0.8, feel: '有点喘，只能短句', use: '提升有氧能力、马拉松配速' },
  { name: 'Z4 阈值区', from: 0.8, to: 0.9, feel: '明显喘，说话费劲', use: '提高乳酸阈值，10K 比赛强度' },
  { name: 'Z5 无氧区', from: 0.9, to: 1, feel: '只能撑几十秒', use: '冲刺、间歇，每周少量' },
]

interface ZoneRow {
  name: string
  from: number
  to: number
  feel: string
  use: string
  low: number
  high: number
}

interface ZoneOut {
  error: string
  maxHr: number
  reserve: number
  rows: ZoneRow[]
}

const EMPTY: ZoneOut = { error: '', maxHr: 0, reserve: 0, rows: [] }

export default function HeartZoneTool() {
  const [age, setAge] = useState('34')
  const [rest, setRest] = useState('60')
  const [method, setMethod] = useState<'percent' | 'karvonen'>('karvonen')

  const out = useMemo<ZoneOut>(() => {
    const years = Number(age)
    const restHr = Number(rest)
    if (!Number.isFinite(years) || years <= 0 || years > 120) return { ...EMPTY, error: '年龄请填 1–120' }
    if (method === 'karvonen' && (!Number.isFinite(restHr) || restHr < 30 || restHr > 120)) return { ...EMPTY, error: '静息心率请填 30–120' }
    const maxHr = 220 - years
    const rows: ZoneRow[] = ZONES.map((zone) => {
      const low = method === 'karvonen' ? restHr + (maxHr - restHr) * zone.from : maxHr * zone.from
      const high = method === 'karvonen' ? restHr + (maxHr - restHr) * zone.to : maxHr * zone.to
      return { ...zone, low: Math.round(low), high: Math.round(high) }
    })
    const reserve = maxHr - restHr
    return { error: '', maxHr, reserve, rows }
  }, [age, rest, method])

  return (
    <ToolLayout title="心率区间计算" description="心率表上那几个区间到底对应多少跳？按年龄与静息心率算出来">
      <Panel
        title="参数"
        action={
          <Segmented
            value={method}
            onChange={(value) => setMethod(value as 'percent' | 'karvonen')}
            options={[
              { value: 'karvonen', label: '储备心率法' },
              { value: 'percent', label: '最大心率百分比' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="年龄" inline>
            <Input value={age} onChange={setAge} type="number" min={1} max={120} ariaLabel="年龄" />
          </Field>
          <Field label="静息心率" inline hint="晨起静卧测 1 分钟，储备心率法才用">
            <Input value={rest} onChange={setRest} type="number" min={30} max={120} ariaLabel="静息心率" />
          </Field>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          最大心率按 220 − 年龄估算（个体差异可达 ±10–15），有实测值请以实测为准。
          {method === 'karvonen' ? ' 储备心率法用（最大 − 静息）分段，同强度下更贴合个人。' : ' 最大心率百分比法简单但对常运动者偏低。'}
        </p>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="心率区间">
          <p className="mono faint" style={{ marginTop: 0 }}>估算最大心率 {out.maxHr} bpm · 储备心率 {out.reserve} bpm</p>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 120 }}>区间</th>
                <th style={{ width: 160 }}>强度</th>
                <th style={{ width: 130 }}>心率范围</th>
                <th>体感 / 用途</th>
              </tr>
            </thead>
            <tbody>
              {out.rows.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td className="mono faint">{Math.round(row.from * 100)}–{Math.round(row.to * 100)}%</td>
                  <td className="mono">{row.low}–{row.high} bpm</td>
                  <td className="faint" style={{ fontSize: 13 }}>{row.feel}；{row.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
