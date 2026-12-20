import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const bodies: Array<{ name: string; g: number }> = [
  { name: '地球', g: 9.807 },
  { name: '月球', g: 1.62 },
  { name: '火星', g: 3.721 },
  { name: '水星', g: 3.7 },
  { name: '金星', g: 8.87 },
  { name: '木星', g: 24.79 },
  { name: '土星', g: 10.44 },
  { name: '天王星', g: 8.69 },
  { name: '海王星', g: 11.15 },
  { name: '太阳', g: 274 },
]

export default function PlanetWeightTool() {
  const [mass, setMass] = useState('70')
  const [mode, setMode] = useState<'mass' | 'weight'>('mass')
  const [earthWeight, setEarthWeight] = useState('700')
  const toast = useToast()

  const result = useMemo(() => {
    const gEarth = 9.807
    let kg = Number(mass)
    if (mode === 'weight') {
      const w = Number(earthWeight)
      if (!Number.isFinite(w) || w <= 0) return { ok: false as const, error: '请输入有效的地球重量（N）' }
      kg = w / gEarth
    }
    if (!Number.isFinite(kg) || kg <= 0) return { ok: false as const, error: '质量需大于 0' }
    const rows = bodies.map(b => ({
      name: b.name,
      g: b.g,
      weight: kg * b.g,
      ratio: b.g / gEarth,
      jump: Math.sqrt(b.g / gEarth),
    }))
    return { ok: true as const, kg, rows }
  }, [mass, mode, earthWeight])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = [`质量 ${result.kg.toFixed(2)} kg（地球上约 ${(result.kg * 9.807).toFixed(1)} N，即 ${result.kg.toFixed(1)} kgf）`, '']
    for (const r of result.rows) {
      lines.push(`${r.name}\t${r.weight.toFixed(1)} N\t${(r.weight / 9.807).toFixed(1)} kgf\t重力 ${r.ratio.toFixed(3)} 倍\t跳高约 ${r.jump.toFixed(2)} 倍`)
    }
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="星球体重换算"
      description="同一质量在地球、月球、火星、木星等 10 个天体上的重量，以及相对跳跃高度倍率。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="输入方式">
            <div className="row" style={{ gap: 8 }}>
              <Button variant={mode === 'mass' ? 'primary' : 'ghost'} onClick={() => setMode('mass')}>按质量 kg</Button>
              <Button variant={mode === 'weight' ? 'primary' : 'ghost'} onClick={() => setMode('weight')}>按地球重量 N</Button>
            </div>
          </Field>
          {mode === 'mass' ? (
            <Field label="质量（kg）">
              <Input value={mass} onChange={setMass} type="number" step={0.1} ariaLabel="质量" />
            </Field>
          ) : (
            <Field label="地球上重量（N）">
              <Input value={earthWeight} onChange={setEarthWeight} type="number" step={1} ariaLabel="地球重量" />
            </Field>
          )}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="各天体重量">
          <table className="data-table">
            <thead>
              <tr><th>天体</th><th>g（m/s²）</th><th>重量 N</th><th>约合 kgf</th><th>相对地球</th><th>跳高倍率</th></tr>
            </thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  <td className="mono">{r.g}</td>
                  <td className="mono">{r.weight.toFixed(1)}</td>
                  <td className="mono">{(r.weight / 9.807).toFixed(1)}</td>
                  <td className="mono">{r.ratio.toFixed(3)}</td>
                  <td className="mono">{r.jump.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="faint" style={{ marginTop: 8, fontSize: 13 }}>
            跳高倍率按「起跳初速相同」估算，实际还受宇航服重量与肌肉适应影响。
          </div>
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
        <ResultBox value={text} rows={13} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>质量不随地点改变，重量（重力）随 g 改变：W = m·g。</li>
          <li>月球 g 约为地球的 1/6，所以 70 kg 的人在月球上「体重」约 11.6 kgf。</li>
          <li>木星是气态巨行星，其 g 指云顶附近的值，进入内部会继续增大。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
