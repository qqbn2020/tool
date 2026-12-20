import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const C = 299792458

export default function AntennaLengthTool() {
  const [freq, setFreq] = useState('145')
  const [unit, setUnit] = useState<'MHz' | 'kHz' | 'GHz'>('MHz')
  const [factor, setFactor] = useState<'0.95' | '1' | '0.85'>('0.95')
  const toast = useToast()

  const result = useMemo(() => {
    const scale = unit === 'kHz' ? 1e3 : unit === 'GHz' ? 1e9 : 1e6
    const f = Number(freq) * scale
    if (!Number.isFinite(f) || f <= 0) return { ok: false as const, error: '频率需大于 0' }
    const lambda = C / f
    const vf = Number(factor)
    return {
      ok: true as const,
      f,
      lambda,
      quarter: (lambda / 4) * vf,
      half: (lambda / 2) * vf,
      fiveEighth: (lambda * 5) / 8 * vf,
      full: lambda * vf,
      radial: (lambda / 4) * 0.95,
      vf,
    }
  }, [freq, unit, factor])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`频率：${(result.f / 1e6).toFixed(3)} MHz（波长 ${result.lambda.toFixed(3)} m）`)
    lines.push(`缩短系数：${result.vf}`)
    lines.push('')
    lines.push(`1/4 波长振子：${result.quarter.toFixed(3)} m`)
    lines.push(`1/2 波长偶极子：${result.half.toFixed(3)} m（每臂 ${(result.half / 2).toFixed(3)} m）`)
    lines.push(`5/8 波长：${result.fiveEighth.toFixed(3)} m`)
    lines.push(`全波长环形：${result.full.toFixed(3)} m`)
    lines.push(`地网/径向（约 1/4 波长）：${result.radial.toFixed(3)} m`)
    lines.push('')
    lines.push(`自由空间波长：${result.lambda.toFixed(4)} m`)
    lines.push(`建议安装高度：≥ ${(result.lambda / 2).toFixed(2)} m`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="天线长度计算"
      description="按工作频率算 1/4、1/2、5/8 波长天线长度，可选缩短系数（裸铜线、带绝缘皮、加感线圈）。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="工作频率">
            <Input value={freq} onChange={setFreq} type="number" step={0.001} ariaLabel="频率" />
          </Field>
          <Field label="单位">
            <Segmented
              value={unit}
              onChange={value => setUnit(value as 'MHz' | 'kHz' | 'GHz')}
              options={[
                { value: 'kHz', label: 'kHz' },
                { value: 'MHz', label: 'MHz' },
                { value: 'GHz', label: 'GHz' },
              ]}
            />
          </Field>
          <Field label="缩短系数" hint="裸铜线 0.95，带皮 0.9，加感 0.8">
            <Segmented
              value={factor}
              onChange={value => setFactor(value as '0.95' | '1' | '0.85')}
              options={[
                { value: '1', label: '理想 1.0' },
                { value: '0.95', label: '常用 0.95' },
                { value: '0.85', label: '加感 0.85' },
              ]}
            />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="长度">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">1/4: {result.quarter.toFixed(2)} m</span>
            <span className="chip mono">1/2: {result.half.toFixed(2)} m</span>
            <span className="chip mono">5/8: {result.fiveEighth.toFixed(2)} m</span>
            <span className="chip mono">λ: {result.lambda.toFixed(2)} m</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>1/4 波长（GP 垂直天线）</td><td className="mono">{result.quarter.toFixed(3)} m</td></tr>
              <tr><td>1/2 波长偶极子总长</td><td className="mono">{result.half.toFixed(3)} m</td></tr>
              <tr><td>偶极子每臂</td><td className="mono">{(result.half / 2).toFixed(3)} m</td></tr>
              <tr><td>5/8 波长</td><td className="mono">{result.fiveEighth.toFixed(3)} m</td></tr>
              <tr><td>自由空间波长</td><td className="mono">{result.lambda.toFixed(4)} m</td></tr>
            </tbody>
          </table>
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>波长 λ = c/f，天线长度 = 波长 × 比例 × 缩短系数；实际架设后仍需用驻波表微调。</li>
          <li>1/4 波长垂直天线需要地网或金属平面作参考地，否则驻波会偏高。</li>
          <li>带绝缘外皮的导线传播速度约 0.9c，因此振子要比理论值短 5–10%。</li>
          <li>VHF/UHF 常用 145 MHz（2 m 波段）、435 MHz（70 cm 波段），1/4 波长分别约 0.49 m、0.16 m。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
