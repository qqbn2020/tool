import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

type Unit = 'mm' | 'inch'

const DENS = [2, 4, 8, 16, 32, 64]

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

const toFraction = (value: number, den: number) => {
  const whole = Math.floor(value)
  const rest = value - whole
  let num = Math.round(rest * den)
  let d = den
  if (num === d) return { whole: whole + 1, num: 0, den: 1, text: `${whole + 1}` }
  const g = gcd(num, d) || 1
  num /= g
  d /= g
  const text = num === 0 ? `${whole}` : `${whole > 0 ? `${whole} ` : ''}${num}/${d}`
  return { whole, num, den: d, text }
}

export default function InchFractionTool() {
  const [unit, setUnit] = useState<Unit>('mm')
  const [value, setValue] = useState('19.05')

  const out = useMemo(() => {
    const raw = Number(value)
    if (!Number.isFinite(raw) || raw < 0) return { inch: 0, rows: [] as { den: number; text: string; diff: number }[], text: '' }
    const inch = unit === 'mm' ? raw / 25.4 : raw
    const rows = DENS.map((den) => {
      const frac = toFraction(inch, den)
      const exact = frac.whole + frac.num / frac.den
      return { den, text: frac.text, diff: inch - exact }
    })
    const text = `${unit === 'mm' ? `${raw} mm` : `${raw} in`} = ${inch.toFixed(4)} in（${(inch * 25.4).toFixed(3)} mm）

${rows.map((row) => `  1/${row.den.toString().padEnd(2, ' ')} 精度：${row.text.padEnd(10, ' ')} 误差 ${(row.diff * 25.4).toFixed(3)} mm`).join('\n')}`
    return { inch, rows, text }
  }, [unit, value])

  return (
    <ToolLayout title="小数与分数英寸换算" description="美制图纸不写 0.375，只写 3/8 英寸；木工按 1/16、机加工按 1/64 取整">
      <Panel title="输入">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={unit}
            onChange={(next) => setUnit(next as Unit)}
            options={[
              { value: 'mm', label: '毫米' },
              { value: 'inch', label: '英寸' },
            ]}
          />
          <Field label={unit === 'mm' ? '毫米（mm）' : '英寸（in）'} inline hint="可填小数">
            <Input value={value} onChange={setValue} type="number" min={0} step={0.5} ariaLabel="长度" style={{ width: 160 }} />
          </Field>
          <div className="chip mono">{out.inch.toFixed(4)} in · {(out.inch * 25.4).toFixed(3)} mm</div>
        </div>
      </Panel>

      <Panel title="各精度下的分数写法">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 120 }}>分度</th>
              <th style={{ width: 200 }}>分数英寸</th>
              <th style={{ width: 140 }}>误差（mm）</th>
            </tr>
          </thead>
          <tbody>
            {out.rows.map((row) => (
              <tr key={row.den}>
                <td className="mono">1/{row.den}</td>
                <td className="mono" style={{ fontWeight: 600 }}>{row.text}&quot;</td>
                <td className="mono" style={{ color: Math.abs(row.diff * 25.4) > 0.4 ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {row.diff >= 0 ? '+' : ''}{(row.diff * 25.4).toFixed(3)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          误差超过 ±0.4 mm 的行标红：木工装配一般容差 0.5 mm，超过就该换更细的分度或直接给小数。
        </p>
      </Panel>

      <Panel title="纯文本">
        <ResultBox value={out.text || '—'} rows={10} />
      </Panel>

      <Panel title="常用对照">
        <table className="data-table">
          <tbody>
            {[
              ['1/16"', '1.588 mm'],
              ['1/8"', '3.175 mm'],
              ['3/16"', '4.763 mm'],
              ['1/4"', '6.350 mm'],
              ['5/16"', '7.938 mm'],
              ['3/8"', '9.525 mm'],
              ['1/2"', '12.700 mm'],
              ['5/8"', '15.875 mm'],
              ['3/4"', '19.050 mm'],
              ['1"', '25.400 mm'],
            ].map(([frac, mm]) => (
              <tr key={frac}>
                <td className="mono" style={{ width: 160 }}>{frac}</td>
                <td className="mono">{mm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
