import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

interface Tier {
  limit: number
  price: number
}

const TIERS: Tier[] = [
  { limit: 180, price: 0.5583 },
  { limit: 400, price: 0.6083 },
  { limit: Infinity, price: 0.8583 },
]

const tierCost = (kwh: number): { cost: number; detail: string[] } => {
  let left = kwh
  let cost = 0
  const detail: string[] = []
  let prev = 0
  for (const tier of TIERS) {
    if (left <= 0) break
    const span = tier.limit === Infinity ? left : Math.min(left, tier.limit - prev)
    if (span <= 0) continue
    cost += span * tier.price
    detail.push(`${Math.round(span)} 度 × ${tier.price.toFixed(4)} = ${(span * tier.price).toFixed(2)} 元`)
    left -= span
    prev = tier.limit
  }
  return { cost, detail }
}

export default function ElectricityCostTool() {
  const [power, setPower] = useState('1200')
  const [hours, setHours] = useState('10')
  const [days, setDays] = useState('30')
  const [price, setPrice] = useState('0.5583')
  const [mode, setMode] = useState<'flat' | 'tier'>('flat')

  const out = useMemo(() => {
    const kw = (Number(power) || 0) / 1000
    const h = Number(hours) || 0
    const d = Number(days) || 30
    const unitPrice = Number(price) || 0
    const perDay = kw * h
    const total = perDay * d
    const flatCost = total * unitPrice
    const tier = tierCost(total)
    const cost = mode === 'tier' ? tier.cost : flatCost
    const avg = total > 0 ? cost / total : 0
    return { kw, perDay, total, cost, avg, perDayCost: mode === 'tier' ? tierCost(perDay).cost : perDay * unitPrice, tier, flatCost }
  }, [power, hours, days, price, mode])

  return (
    <ToolLayout title="电器耗电与电费" description="买家电前算笔账：标称功率 × 实际运行时间 × 电价，比铭牌更有说服力">
      <Panel
        title="参数"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'flat' | 'tier')}
            options={[
              { value: 'flat', label: '单一电价' },
              { value: 'tier', label: '居民阶梯价' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="功率（瓦）" inline>
            <Input value={power} onChange={setPower} type="number" min={1} ariaLabel="功率" />
          </Field>
          <Field label="每天用（小时）" inline>
            <Input value={hours} onChange={setHours} type="number" min={0} step={0.5} ariaLabel="每天小时" />
          </Field>
          <Field label="天数" inline>
            <Input value={days} onChange={setDays} type="number" min={1} ariaLabel="天数" />
          </Field>
          {mode === 'flat' && (
            <Field label="电价（元/度）" inline>
              <Input value={price} onChange={setPrice} type="number" step={0.01} ariaLabel="电价" />
            </Field>
          )}
        </div>
        <p className="faint" style={{ marginTop: 10, fontSize: 12.5 }}>
          阶梯价按常见三档：≤180 度 0.5583、181–400 度 0.6083、400 度以上 0.8583 元/度（各地不同，仅示意）。
        </p>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 180 }}>功率</td>
              <td className="mono">{out.kw.toFixed(3)} kW</td>
            </tr>
            <tr>
              <td>每天耗电</td>
              <td className="mono">{out.perDay.toFixed(2)} 度 · 约 {out.perDayCost.toFixed(2)} 元</td>
            </tr>
            <tr>
              <td>{Number(days) || 30} 天耗电</td>
              <td className="mono">{out.total.toFixed(2)} 度</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>总电费</td>
              <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>{out.cost.toFixed(2)} 元</td>
            </tr>
            <tr>
              <td>平均电价</td>
              <td className="mono">{out.avg.toFixed(4)} 元/度</td>
            </tr>
            <tr>
              <td>折算碳排放</td>
              <td className="mono">{(out.total * 0.5703).toFixed(1)} kg CO₂（0.5703 kg/度）</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="阶梯价明细">
        <ResultBox
          rows={4}
          value={
            mode === 'tier'
              ? out.tier.detail.length
                ? out.tier.detail.join('\n')
                : '耗电为 0'
              : `单一电价下总电费 ${out.flatCost.toFixed(2)} 元；切到「居民阶梯价」可看分档计算。`
          }
        />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          注意变频空调、冰箱这类设备的实际功率不是恒定的：定频才按铭牌算，变频要按平均功率（通常为额定的 30%–60%）。
        </p>
      </Panel>
    </ToolLayout>
  )
}
