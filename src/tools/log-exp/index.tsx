import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { fmt } from '../../shared/lib/expr'

export default function LogExpTool() {
  const [x, setX] = useState('1000')
  const [base, setBase] = useState('3')

  const { rows, error, notes } = useMemo(() => {
    const value = Number(x)
    const b = Number(base)
    if (!Number.isFinite(value) || !Number.isFinite(b)) {
      return { rows: [] as [string, string][], error: '请输入数字', notes: [] as string[] }
    }
    const rows: [string, string][] = []
    const notes: string[] = []
    if (value > 0) {
      rows.push(['ln x（自然对数）', fmt(Math.log(value))])
      rows.push(['lg x（以 10 为底）', fmt(Math.log10(value))])
      rows.push(['log₂ x', fmt(Math.log2(value))])
      if (b > 0 && b !== 1) {
        rows.push([`log_${b} x（以 ${b} 为底）`, fmt(Math.log(value) / Math.log(b))])
        rows.push(['换底公式', `log_${b} x = ln x / ln ${b}`])
        notes.push(`反算校验：${b} 的 ${fmt(Math.log(value) / Math.log(b), 6)} 次方 = ${fmt(Math.pow(b, Math.log(value) / Math.log(b)), 8)}`)
      } else {
        notes.push('底数需大于 0 且不等于 1')
      }
      rows.push(['log₁₀(1 + x)（小数更精确）', fmt(Math.log1p(value))])
    } else {
      notes.push('对数只对正数有定义，x ≤ 0 时仅显示指数部分')
    }
    rows.push(['e^x', fmt(Math.exp(value))])
    rows.push(['2^x', fmt(Math.pow(2, value))])
    rows.push(['10^x', fmt(Math.pow(10, value))])
    if (b > 0) rows.push([`${b}^x`, fmt(Math.pow(b, value))])
    rows.push(['x 的平方根', value >= 0 ? fmt(Math.sqrt(value)) : '负数无实根'])
    rows.push(['20·lg(x)（分贝，x 为功率比）', value > 0 ? `${fmt(20 * Math.log10(value))} dB` : '—'])
    rows.push(['−lg(x)（pH，x 为氢离子浓度）', value > 0 ? fmt(-Math.log10(value)) : '—'])
    return { rows, error: '', notes }
  }, [x, base])

  return (
    <ToolLayout title="对数与指数" description="输入一个数，同时给出各种底的对数、指数与幂，附换底公式与分贝 / pH 换算">
      <Panel title="输入">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="数值 x" hint="对数要求 x > 0" inline>
            <Input value={x} onChange={setX} placeholder="1000" ariaLabel="数值 x" />
          </Field>
          <Field label="自定义底数 b" hint="b > 0 且 b ≠ 1" inline>
            <Input value={base} onChange={setBase} placeholder="3" ariaLabel="底数" />
          </Field>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          结果保留 10 位有效数字，超出范围自动转科学计数法；对数与指数互为逆运算，可直接用来验算。
        </p>
      </Panel>

      <Panel title="结果">
        {error ? (
          <p className="faint">{error}</p>
        ) : (
          <>
            <table className="data-table">
              <tbody>
                {rows.map(([label, cell]) => (
                  <tr key={label}>
                    <td style={{ width: 300 }}>{label}</td>
                    <td className="mono">{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {notes.length > 0 && (
              <p className="faint" style={{ marginTop: 10 }}>
                {notes.join('；')}
              </p>
            )}
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
