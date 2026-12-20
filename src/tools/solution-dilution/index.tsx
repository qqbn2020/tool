import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'molarity' | 'dilution'

interface Values {
  ok: boolean
  error?: string
  moles: number
  molarity: number
  massConc: number
  v2: number
  add: number
  factor: number
}

const empty: Values = { ok: false, moles: 0, molarity: 0, massConc: 0, v2: 0, add: 0, factor: 0 }

export default function SolutionDilutionTool() {
  const [mode, setMode] = useState<Mode>('molarity')
  const [mass, setMass] = useState('5.844')
  const [molarMass, setMolarMass] = useState('58.44')
  const [volume, setVolume] = useState('1')
  const [c1, setC1] = useState('1')
  const [v1, setV1] = useState('100')
  const [c2, setC2] = useState('0.1')
  const toast = useToast()

  const result = useMemo<Values>(() => {
    if (mode === 'molarity') {
      const m = Number(mass)
      const mm = Number(molarMass)
      const v = Number(volume)
      if (!Number.isFinite(m) || m < 0) return { ...empty, error: '质量需为非负数' }
      if (!Number.isFinite(mm) || mm <= 0) return { ...empty, error: '摩尔质量需大于 0' }
      if (!Number.isFinite(v) || v <= 0) return { ...empty, error: '溶液体积需大于 0' }
      const moles = m / mm
      return {
        ok: true,
        moles,
        molarity: moles / v,
        massConc: m / v,
        v2: 0,
        add: 0,
        factor: 0,
      }
    }
    const a = Number(c1)
    const b = Number(v1)
    const c = Number(c2)
    if (!Number.isFinite(a) || a <= 0) return { ...empty, error: '母液浓度需大于 0' }
    if (!Number.isFinite(b) || b <= 0) return { ...empty, error: '母液体积需大于 0' }
    if (!Number.isFinite(c) || c <= 0) return { ...empty, error: '目标浓度需大于 0' }
    if (c > a) return { ...empty, error: '目标浓度不能高于母液浓度（稀释不会变浓）' }
    const v2 = (a * b) / c
    return {
      ok: true,
      moles: 0,
      molarity: 0,
      massConc: 0,
      v2,
      add: v2 - b,
      factor: a / c,
    }
  }, [mode, mass, molarMass, volume, c1, v1, c2])

  const text = useMemo(() => {
    if (!result.ok) return result.error ?? ''
    const lines: string[] = []
    if (mode === 'molarity') {
      lines.push(`称取 ${mass} g，摩尔质量 ${molarMass} g/mol`)
      lines.push(`物质的量：${result.moles.toFixed(5)} mol`)
      lines.push(`定容至 ${volume} L 后浓度：${result.molarity.toFixed(5)} mol/L`)
      lines.push(`质量浓度：${result.massConc.toFixed(3)} g/L = ${(result.massConc * 1000).toFixed(1)} mg/L`)
      lines.push(`毫摩尔浓度：${(result.molarity * 1000).toFixed(2)} mmol/L`)
    } else {
      lines.push(`母液 ${c1} mol/L × ${v1} mL`)
      lines.push(`稀释到 ${c2} mol/L，需定容至 ${result.v2.toFixed(2)} mL`)
      lines.push(`稀释倍数：${result.factor.toFixed(2)} 倍`)
      lines.push(`需加入溶剂：${result.add.toFixed(2)} mL`)
    }
    return lines.join('\n')
  }, [result, mode, mass, molarMass, volume, c1, v1, c2])

  return (
    <ToolLayout
      title="溶液浓度与稀释计算"
      description="按质量与摩尔质量算摩尔浓度、质量浓度，或用 C₁V₁ = C₂V₂ 算稀释定容体积与需加溶剂量。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as Mode)}
          options={[
            { value: 'molarity', label: '配制浓度' },
            { value: 'dilution', label: '稀释换算' },
          ]}
        />
      </Panel>

      {mode === 'molarity' ? (
        <Panel title="配制">
          <div className="grid2">
            <Field label="溶质质量（g）">
              <Input value={mass} onChange={setMass} type="number" step={0.001} ariaLabel="溶质质量" />
            </Field>
            <Field label="摩尔质量（g/mol）" hint="NaCl 58.44、葡萄糖 180.16">
              <Input value={molarMass} onChange={setMolarMass} type="number" step={0.01} ariaLabel="摩尔质量" />
            </Field>
            <Field label="定容体积（L）">
              <Input value={volume} onChange={setVolume} type="number" step={0.001} ariaLabel="定容体积" />
            </Field>
          </div>
        </Panel>
      ) : (
        <Panel title="稀释">
          <div className="grid2">
            <Field label="母液浓度 C₁（mol/L）">
              <Input value={c1} onChange={setC1} type="number" step={0.001} ariaLabel="母液浓度" />
            </Field>
            <Field label="母液体积 V₁（mL）">
              <Input value={v1} onChange={setV1} type="number" step={1} ariaLabel="母液体积" />
            </Field>
            <Field label="目标浓度 C₂（mol/L）">
              <Input value={c2} onChange={setC2} type="number" step={0.001} ariaLabel="目标浓度" />
            </Field>
          </div>
        </Panel>
      )}

      {!result.ok && <div style={{ color: 'var(--danger)' }}>{result.error}</div>}

      {result.ok && (
        <Panel title="结果">
          {mode === 'molarity' ? (
            <>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <span className="chip chip-ok mono">{result.molarity.toFixed(4)} mol/L</span>
                <span className="chip mono">{result.moles.toFixed(4)} mol</span>
                <span className="chip mono">{result.massConc.toFixed(2)} g/L</span>
              </div>
              <table className="data-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr><td>物质的量</td><td className="mono">{result.moles.toFixed(5)} mol</td></tr>
                  <tr><td>摩尔浓度</td><td className="mono">{result.molarity.toFixed(5)} mol/L</td></tr>
                  <tr><td>毫摩尔浓度</td><td className="mono">{(result.molarity * 1000).toFixed(2)} mmol/L</td></tr>
                  <tr><td>质量浓度</td><td className="mono">{result.massConc.toFixed(3)} g/L</td></tr>
                </tbody>
              </table>
            </>
          ) : (
            <>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <span className="chip chip-ok mono">定容至 {result.v2.toFixed(1)} mL</span>
                <span className="chip mono">加溶剂 {result.add.toFixed(1)} mL</span>
                <span className="chip mono">{result.factor.toFixed(2)}×</span>
              </div>
              <table className="data-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr><td>稀释倍数</td><td className="mono">{result.factor.toFixed(3)} 倍</td></tr>
                  <tr><td>最终体积</td><td className="mono">{result.v2.toFixed(2)} mL</td></tr>
                  <tr><td>需加溶剂</td><td className="mono">{result.add.toFixed(2)} mL</td></tr>
                  <tr><td>浓度比 C₁/C₂</td><td className="mono">{c1} / {c2}</td></tr>
                </tbody>
              </table>
            </>
          )}
        </Panel>
      )}

      <Panel
        title="文本报告"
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
        <ResultBox value={text} rows={8} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>摩尔浓度 c = n/V = m/(M·V)，质量浓度 ρ = m/V，两者可互相换算。</li>
          <li>稀释用 C₁V₁ = C₂V₂，需加溶剂量 = 定容体积 − 母液体积；实际操作先加至近刻度再定容。</li>
          <li>高浓度时体积不具严格加和性，精密实验请用容量瓶并做密度校正。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
