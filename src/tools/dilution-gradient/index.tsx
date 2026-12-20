import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'serial' | 'half'

export default function DilutionGradientTool() {
  const [mode, setMode] = useState<Mode>('serial')
  const [stock, setStock] = useState('1')
  const [factor, setFactor] = useState('10')
  const [count, setCount] = useState('6')
  const [volume, setVolume] = useState('1')
  const toast = useToast()

  const result = useMemo(() => {
    const c0 = Number(stock)
    const f = Number(factor)
    const n = Math.round(Number(count))
    const v = Number(volume)
    if (!Number.isFinite(c0) || c0 <= 0) return { ok: false as const, error: '母液浓度需大于 0' }
    if (!Number.isFinite(f) || f <= 1) return { ok: false as const, error: '稀释倍数需大于 1' }
    if (!Number.isFinite(n) || n < 1 || n > 20) return { ok: false as const, error: '梯度级数需在 1–20 之间' }
    if (!Number.isFinite(v) || v <= 0) return { ok: false as const, error: '单管体积需大于 0' }
    const rows: Array<{ tube: number; conc: number; ratio: string; stockVol: number; diluentVol: number }> = []
    let conc = c0
    for (let i = 1; i <= n; i++) {
      conc = mode === 'serial' ? c0 / f ** i : c0 / 2 ** i
      const divisor = mode === 'serial' ? f : 2
      const stockVol = v / divisor
      rows.push({
        tube: i,
        conc,
        ratio: mode === 'serial' ? `1:${Math.round(f ** i)}` : `1:${2 ** i}`,
        stockVol,
        diluentVol: v - stockVol,
      })
    }
    return { ok: true as const, rows, totalVolume: v * n, c0, f, n, v }
  }, [mode, stock, factor, count, volume])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`母液浓度 ${result.c0}，${mode === 'serial' ? `${result.f} 倍` : '2 倍'}系列稀释，共 ${result.n} 管，每管 ${result.v} mL`)
    lines.push('')
    lines.push('管号\t浓度\t稀释比\t母液量(mL)\t稀释液量(mL)')
    for (const r of result.rows) {
      lines.push(`${r.tube}\t${r.conc.toPrecision(4)}\t${r.ratio}\t${r.stockVol.toFixed(3)}\t${r.diluentVol.toFixed(3)}`)
    }
    lines.push('')
    lines.push(`总配液量：${result.totalVolume.toFixed(2)} mL`)
    lines.push('操作：从上一管取母液量加入下一管稀释液中，混匀后依次传递。')
    return lines.join('\n')
  }, [result, mode])

  return (
    <ToolLayout
      title="稀释梯度生成器"
      description="生成倍比或 2 倍系列稀释方案，给出每管所需母液量与稀释液量，可直接照表操作。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="稀释方式">
            <Segmented
              value={mode}
              onChange={value => setMode(value as Mode)}
              options={[
                { value: 'serial', label: '倍比稀释' },
                { value: 'half', label: '2 倍系列' },
              ]}
            />
          </Field>
          <Field label="母液浓度">
            <Input value={stock} onChange={setStock} type="number" step={0.01} ariaLabel="母液浓度" />
          </Field>
          {mode === 'serial' && (
            <Field label="稀释倍数">
              <Input value={factor} onChange={setFactor} type="number" step={1} ariaLabel="稀释倍数" />
            </Field>
          )}
          <Field label="梯度级数">
            <Input value={count} onChange={setCount} type="number" min={1} max={20} step={1} ariaLabel="级数" />
          </Field>
          <Field label="每管体积（mL）">
            <Input value={volume} onChange={setVolume} type="number" step={0.1} ariaLabel="每管体积" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="方案表">
          <table className="data-table">
            <thead>
              <tr><th>管号</th><th>浓度</th><th>稀释比</th><th>母液 mL</th><th>稀释液 mL</th></tr>
            </thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.tube}>
                  <td className="mono">{r.tube}</td>
                  <td className="mono">{r.conc.toPrecision(4)}</td>
                  <td className="mono">{r.ratio}</td>
                  <td className="mono">{r.stockVol.toFixed(3)}</td>
                  <td className="mono">{r.diluentVol.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="方案文本"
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
          <li>倍比稀释：每管浓度 = 母液浓度 / 倍数ⁿ；母液量 = 每管体积 / 倍数。</li>
          <li>2 倍系列即常见的对半稀释，用于 MIC 测定、抗体效价等实验。</li>
          <li>实际操作先加稀释液再加母液，逐级传递时每次都要换枪头并充分混匀。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
