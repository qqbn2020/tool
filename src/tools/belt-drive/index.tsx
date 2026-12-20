import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function BeltDriveTool() {
  const [d1, setD1] = useState('80')
  const [d2, setD2] = useState('160')
  const [center, setCenter] = useState('400')
  const [rpm, setRpm] = useState('1450')
  const toast = useToast()

  const result = useMemo(() => {
    const a = Number(d1)
    const b = Number(d2)
    const c = Number(center)
    const n = Number(rpm)
    if (![a, b, c].every(v => Number.isFinite(v) && v > 0)) return { ok: false as const, error: '带轮直径与中心距需为正数' }
    if (c <= (a + b) / 2) return { ok: false as const, error: '中心距需大于两轮半径之和' }
    const length = 2 * c + (Math.PI * (a + b)) / 2 + ((b - a) ** 2) / (4 * c)
    const ratio = b / a
    const n2 = Number.isFinite(n) ? n / ratio : 0
    const v = Number.isFinite(n) ? (Math.PI * (a / 1000) * n) / 60 : 0
    const wrap = 180 - (57.3 * (b - a)) / c
    return { ok: true as const, length, ratio, n2, v, wrap }
  }, [d1, d2, center, rpm])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`带轮：主动 φ${d1} mm，从动 φ${d2} mm，中心距 ${center} mm`)
    lines.push(`传动比 i = ${result.ratio.toFixed(3)} : 1`)
    lines.push(`所需带长（基准长度）≈ ${result.length.toFixed(1)} mm`)
    lines.push(`主动轮转速 ${rpm} rpm → 从动轮 ${result.n2.toFixed(1)} rpm`)
    lines.push(`带速 v = ${result.v.toFixed(2)} m/s`)
    lines.push(`小轮包角 ≈ ${result.wrap.toFixed(1)}°`)
    lines.push('')
    lines.push(`建议选用标准带长：${[800, 900, 1000, 1120, 1250, 1400, 1600, 1800, 2000].reduce((best, cur) => Math.abs(cur - result.length) < Math.abs(best - result.length) ? cur : best, 800)} mm`)
    lines.push('注意：带速超过 25–30 m/s 需做动平衡，包角小于 120° 应加张紧轮。')
    return lines.join('\n')
  }, [result, d1, d2, center, rpm])

  return (
    <ToolLayout
      title="带传动计算"
      description="按带轮直径与中心距算带长、传动比、从动轮转速、带速与小轮包角。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="主动轮直径（mm）">
            <Input value={d1} onChange={setD1} type="number" step={1} ariaLabel="主动轮直径" />
          </Field>
          <Field label="从动轮直径（mm）">
            <Input value={d2} onChange={setD2} type="number" step={1} ariaLabel="从动轮直径" />
          </Field>
          <Field label="中心距（mm）">
            <Input value={center} onChange={setCenter} type="number" step={1} ariaLabel="中心距" />
          </Field>
          <Field label="主动轮转速（rpm）">
            <Input value={rpm} onChange={setRpm} type="number" step={1} ariaLabel="转速" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.length.toFixed(0)} mm</span>
            <span className="chip mono">{result.ratio.toFixed(2)} : 1</span>
            <span className="chip mono">{result.n2.toFixed(0)} rpm</span>
            <span className="chip mono">{result.v.toFixed(2)} m/s</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>带长</td><td className="mono">{result.length.toFixed(1)} mm</td></tr>
              <tr><td>传动比</td><td className="mono">{result.ratio.toFixed(3)}</td></tr>
              <tr><td>从动轮转速</td><td className="mono">{result.n2.toFixed(1)} rpm</td></tr>
              <tr><td>带速</td><td className="mono">{result.v.toFixed(3)} m/s</td></tr>
              <tr><td>小轮包角</td><td className="mono">{result.wrap.toFixed(1)}°</td></tr>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>带长近似公式：L ≈ 2C + π(D₁+D₂)/2 + (D₂−D₁)²/(4C)，结果为基准长度，选型后按标准带长微调中心距。</li>
          <li>传动比 i = D₂/D₁（忽略打滑），打滑会让实际从动转速略低 1–3%。</li>
          <li>小轮包角 α ≈ 180° − 57.3°×(D₂−D₁)/C，包角过小传力下降，应增大中心距或减小直径差。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
