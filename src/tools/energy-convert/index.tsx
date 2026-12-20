import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const units: Array<{ key: string; label: string; toJ: number }> = [
  { key: 'J', label: '焦耳 J', toJ: 1 },
  { key: 'kJ', label: '千焦 kJ', toJ: 1e3 },
  { key: 'MJ', label: '兆焦 MJ', toJ: 1e6 },
  { key: 'cal', label: '卡 cal', toJ: 4.184 },
  { key: 'kcal', label: '千卡 kcal（大卡）', toJ: 4184 },
  { key: 'Wh', label: '瓦时 Wh', toJ: 3600 },
  { key: 'kWh', label: '千瓦时 kWh（度）', toJ: 3.6e6 },
  { key: 'BTU', label: '英热单位 BTU', toJ: 1055.05585262 },
  { key: 'ftlb', label: '英尺磅 ft·lb', toJ: 1.3558179483 },
  { key: 'eV', label: '电子伏 eV', toJ: 1.602176634e-19 },
]

export default function EnergyConvertTool() {
  const [value, setValue] = useState('1')
  const [unit, setUnit] = useState('kWh')
  const [price, setPrice] = useState('0.55')
  const toast = useToast()

  const result = useMemo(() => {
    const v = Number(value)
    const p = Number(price)
    const u = units.find(x => x.key === unit) ?? units[0]
    if (!Number.isFinite(v)) return { ok: false as const, error: '请输入有效数值' }
    const joule = v * u.toJ
    const rows = units.map(x => ({ label: x.label, value: joule / x.toJ }))
    const kwh = joule / 3.6e6
    const cost = Number.isFinite(p) ? kwh * p : 0
    return { ok: true as const, joule, rows, kwh, cost, hasPrice: Number.isFinite(p), unitLabel: u.label }
  }, [value, unit, price])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = [`${value} ${result.unitLabel} = ${result.joule.toExponential(6)} J`, '']
    for (const r of result.rows) lines.push(`${r.label}\t${r.value.toPrecision(8)}`)
    if (result.hasPrice) {
      lines.push('')
      lines.push(`折合电量 ${result.kwh.toPrecision(6)} kWh，按 ${price} 元/度计电费约 ${result.cost.toFixed(2)} 元`)
    }
    return lines.join('\n')
  }, [result, value, price])

  return (
    <ToolLayout
      title="能量单位换算"
      description="焦耳、卡路里、瓦时、千瓦时、BTU、电子伏等能量单位互转，可顺手估算电费。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="数值">
            <Input value={value} onChange={setValue} type="number" step={0.01} ariaLabel="数值" />
          </Field>
          <Field label="单位">
            <Select value={unit} onChange={setUnit} options={units.map(u => ({ value: u.key, label: u.label }))} ariaLabel="单位" />
          </Field>
          <Field label="电价（元/度）" hint="仅用于估算，可留空">
            <Input value={price} onChange={setPrice} type="number" step={0.01} ariaLabel="电价" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="换算结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.joule.toExponential(4)} J</span>
            <span className="chip mono">{result.kwh.toPrecision(4)} kWh</span>
            {result.hasPrice && <span className="chip mono">约 {result.cost.toFixed(2)} 元</span>}
          </div>
          <table className="data-table">
            <thead><tr><th>单位</th><th>数值</th></tr></thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td className="mono">{r.value.toPrecision(8)}</td>
                </tr>
              ))}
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>1 kWh = 3.6 MJ = 860 kcal，1 kcal 就是食品标签上的「大卡」。</li>
          <li>1 eV = 1.602176634×10⁻¹⁹ J，数值极小，换算时用科学计数法更直观。</li>
          <li>电费按「用电量 × 电价」估算，未计入阶梯电价、峰谷电价与服务费。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
