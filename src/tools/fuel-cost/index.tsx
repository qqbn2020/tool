import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

export default function FuelCostTool() {
  const [distance, setDistance] = useState('420')
  const [consumption, setConsumption] = useState('7.5')
  const [price, setPrice] = useState('7.68')
  const [people, setPeople] = useState('3')
  const [toll, setToll] = useState('180')
  const [altConsumption, setAltConsumption] = useState('6.2')

  const out = useMemo(() => {
    const km = Math.max(0, Number(distance) || 0)
    const l100 = Math.max(0.1, Number(consumption) || 7.5)
    const yuan = Math.max(0, Number(price) || 0)
    const persons = Math.max(1, Number(people) || 1)
    const tollFee = Math.max(0, Number(toll) || 0)
    const liters = (km * l100) / 100
    const fuel = liters * yuan
    const total = fuel + tollFee
    const mpg = l100 > 0 ? 235.214583 / l100 : 0
    const kmPerLiter = 100 / l100
    const altLiters = (km * Math.max(0.1, Number(altConsumption) || 0)) / 100
    const altFuel = altLiters * yuan
    return {
      liters,
      fuel,
      total,
      perPerson: total / persons,
      perKm: km > 0 ? total / km : 0,
      mpg,
      kmPerLiter,
      costPerLiter100: 100 * (yuan / l100) / 100,
      altFuel,
      save: fuel - altFuel,
      co2: liters * 2.31,
    }
  }, [distance, consumption, price, people, toll, altConsumption])

  return (
    <ToolLayout title="油耗与油费计算" description="自驾前先算个准数：油钱、过路费、人均分摊，外加 L/100km 与 MPG 换算">
      <Panel title="行程与车辆">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="单程里程（km）" inline>
            <Input value={distance} onChange={setDistance} type="number" min={0} step={10} ariaLabel="里程" style={{ width: 120 }} />
          </Field>
          <Field label="百公里油耗（L）" inline>
            <Input value={consumption} onChange={setConsumption} type="number" min={0.1} step={0.1} ariaLabel="油耗" style={{ width: 120 }} />
          </Field>
          <Field label="油价（元/L）" inline>
            <Input value={price} onChange={setPrice} type="number" min={0} step={0.01} ariaLabel="油价" style={{ width: 120 }} />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="出行人数" inline>
            <Input value={people} onChange={setPeople} type="number" min={1} step={1} ariaLabel="人数" style={{ width: 100 }} />
          </Field>
          <Field label="过路费（元）" inline hint="往返合计更准">
            <Input value={toll} onChange={setToll} type="number" min={0} step={10} ariaLabel="过路费" style={{ width: 120 }} />
          </Field>
          <Field label="对比油耗（L）" inline hint="换个车或换台车比一比">
            <Input value={altConsumption} onChange={setAltConsumption} type="number" min={0.1} step={0.1} ariaLabel="对比油耗" style={{ width: 120 }} />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 170 }}>耗油量</td>
              <td className="mono">{out.liters.toFixed(2)} L</td>
            </tr>
            <tr>
              <td>油费</td>
              <td className="mono" style={{ fontWeight: 600, color: 'var(--accent)' }}>¥ {out.fuel.toFixed(2)}</td>
            </tr>
            <tr>
              <td>油费 + 过路费</td>
              <td className="mono">¥ {out.total.toFixed(2)}</td>
            </tr>
            <tr>
              <td>人均分摊</td>
              <td className="mono">¥ {out.perPerson.toFixed(2)}</td>
            </tr>
            <tr>
              <td>每公里成本</td>
              <td className="mono">¥ {out.perKm.toFixed(3)} / km</td>
            </tr>
            <tr>
              <td>折合 MPG（美制）</td>
              <td className="mono">{out.mpg.toFixed(1)} mpg · 每升约跑 {out.kmPerLiter.toFixed(1)} km</td>
            </tr>
            <tr>
              <td>对比方案油费</td>
              <td className="mono">
                ¥ {out.altFuel.toFixed(2)}（{out.save >= 0 ? '省' : '多花'} ¥ {Math.abs(out.save).toFixed(2)}）
              </td>
            </tr>
            <tr>
              <td>碳排放估算</td>
              <td className="mono">{out.co2.toFixed(1)} kg CO₂</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          MPG ↔ L/100km 用 <code className="mono">235.215 ÷ L/100km</code> 换算（美制加仑）；
          英制加仑对应系数为 <code className="mono">282.48</code>。碳排放按每升汽油 2.31 kg CO₂ 估算。
        </p>
      </Panel>

      <Panel title="口径说明">
        <ResultBox
          rows={5}
          value={`耗油量 = 里程 × 油耗 ÷ 100
油费 = 耗油量 × 油价
人均 = (油费 + 过路费 + 停车费 / 其他) ÷ 人数

表显油耗通常比实测低 5%–10%（厂商调校 + 怠速不计入），
想更准就记「两次加满之间的里程 ÷ 加油升数」。`}
        />
      </Panel>
    </ToolLayout>
  )
}
