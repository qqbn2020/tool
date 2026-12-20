import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const US_GAL = 3.785411784
const UK_GAL = 4.54609
const US_MI = 1.609344

export default function FuelEconomyConvertTool() {
  const [per100, setPer100] = useState('7.5')
  const [price, setPrice] = useState('7.8')
  const [distance, setDistance] = useState('100')
  const toast = useToast()

  const result = useMemo(() => {
    const l100 = Number(per100)
    const p = Number(price)
    const km = Number(distance)
    if (!Number.isFinite(l100) || l100 <= 0) return { ok: false as const, error: '请输入大于 0 的百公里油耗' }
    const kmPerL = 100 / l100
    const mpgUS = (100 * US_GAL) / (l100 * US_MI)
    const mpgUK = (100 * UK_GAL) / (l100 * US_MI)
    const litersForDist = (l100 / 100) * (Number.isFinite(km) ? km : 0)
    const cost = litersForDist * (Number.isFinite(p) ? p : 0)
    const costPerKm = (l100 / 100) * (Number.isFinite(p) ? p : 0)
    return { ok: true as const, l100, kmPerL, mpgUS, mpgUK, litersForDist, cost, costPerKm, km, priceOk: Number.isFinite(p) }
  }, [per100, price, distance])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`百公里油耗 ${result.l100} L/100km`)
    lines.push(`每升行驶 ${result.kmPerL.toFixed(2)} km/L`)
    lines.push(`美制 ${result.mpgUS.toFixed(2)} mpg（US）`)
    lines.push(`英制 ${result.mpgUK.toFixed(2)} mpg（UK）`)
    lines.push('')
    lines.push(`行驶 ${result.km} km 约耗油 ${result.litersForDist.toFixed(2)} L`)
    if (result.priceOk) {
      lines.push(`按 ${price} 元/L 计，油费约 ${result.cost.toFixed(2)} 元，每公里 ${result.costPerKm.toFixed(3)} 元`)
    }
    return lines.join('\n')
  }, [result, price])

  return (
    <ToolLayout
      title="油耗单位换算"
      description="L/100km、km/L、美制与英制 mpg 互转，并按油价算总油费与每公里成本。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="百公里油耗（L/100km）">
            <Input value={per100} onChange={setPer100} type="number" step={0.1} ariaLabel="百公里油耗" />
          </Field>
          <Field label="油价（元/L）">
            <Input value={price} onChange={setPrice} type="number" step={0.01} ariaLabel="油价" />
          </Field>
          <Field label="行驶距离（km）">
            <Input value={distance} onChange={setDistance} type="number" step={1} ariaLabel="行驶距离" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.kmPerL.toFixed(2)} km/L</span>
            <span className="chip mono">{result.mpgUS.toFixed(1)} mpg(US)</span>
            <span className="chip mono">{result.mpgUK.toFixed(1)} mpg(UK)</span>
            {result.priceOk && <span className="chip mono">{result.cost.toFixed(2)} 元</span>}
          </div>
          <table className="data-table">
            <tbody>
              <tr><td>每升可行驶</td><td className="mono">{result.kmPerL.toFixed(3)} km</td></tr>
              <tr><td>美制 mpg（1 gal = 3.785 L）</td><td className="mono">{result.mpgUS.toFixed(3)}</td></tr>
              <tr><td>英制 mpg（1 gal = 4.546 L）</td><td className="mono">{result.mpgUK.toFixed(3)}</td></tr>
              <tr><td>{result.km} km 耗油</td><td className="mono">{result.litersForDist.toFixed(2)} L</td></tr>
              <tr><td>油费</td><td className="mono">{result.cost.toFixed(2)} 元</td></tr>
              <tr><td>每公里成本</td><td className="mono">{result.costPerKm.toFixed(3)} 元/km</td></tr>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>mpg 与 L/100km 是倒数关系（带单位换系数），数值上不是线性对应，油耗越低 mpg 涨得越快。</li>
          <li>美制加仑 3.785 L、英制加仑 4.546 L，同一辆车英制 mpg 比美制高约 20%。</li>
          <li>表显油耗通常偏低 5–10%，用「两次加满的油量与里程差」手算更准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
