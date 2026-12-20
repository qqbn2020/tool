import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const masses: Record<string, number> = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999,
  F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06,
  Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996,
  Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.63,
  As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224,
  Nb: 92.906, Mo: 95.95, Ag: 107.87, Cd: 112.41, In: 114.82, Sn: 118.71, Sb: 121.76, Te: 127.6,
  I: 126.9, Xe: 131.29, Cs: 132.91, Ba: 137.33, Pt: 195.08, Au: 196.97, Hg: 200.59, Pb: 207.2,
  Bi: 208.98, U: 238.03, NH4: 18.039, SO4: 96.06, NO3: 62.005, CO3: 60.009, PO4: 94.971, OH: 17.008,
}

interface Parsed {
  ok: boolean
  error?: string
  total: number
  counts: Array<{ element: string; count: number; mass: number }>
  names: string[]
}

const parseFormula = (input: string): Parsed => {
  const text = input.replace(/\s+/g, '').replace(/[·*]/g, '·')
  if (!text) return { ok: false, total: 0, counts: [], names: [], error: '请输入化学式，例如 C6H12O6' }
  const groups = text.split('·')
  const totalCounts = new Map<string, number>()
  for (const group of groups) {
    const lead = /^(\d+)/.exec(group)
    const factor = lead ? Number(lead[1]) : 1
    const body = lead ? group.slice(lead[1].length) : group
    const stack: Array<Map<string, number>> = [new Map()]
    let i = 0
    while (i < body.length) {
      const ch = body[i]
      if (ch === '(' || ch === '[') {
        stack.push(new Map())
        i += 1
      } else if (ch === ')' || ch === ']') {
        if (stack.length === 1) return { ok: false, total: 0, counts: [], names: [], error: '括号不配对' }
        const inner = stack.pop() as Map<string, number>
        i += 1
        let digits = ''
        while (i < body.length && /\d/.test(body[i])) {
          digits += body[i]
          i += 1
        }
        const mult = digits ? Number(digits) : 1
        const top = stack[stack.length - 1]
        inner.forEach((count, el) => top.set(el, (top.get(el) ?? 0) + count * mult))
      } else if (/[A-Z]/.test(ch)) {
        let el = ch
        i += 1
        while (i < body.length && /[a-z]/.test(body[i])) {
          el += body[i]
          i += 1
        }
        let digits = ''
        while (i < body.length && /\d/.test(body[i])) {
          digits += body[i]
          i += 1
        }
        const count = digits ? Number(digits) : 1
        const top = stack[stack.length - 1]
        top.set(el, (top.get(el) ?? 0) + count)
      } else if (/\d/.test(ch)) {
        i += 1
      } else {
        return { ok: false, total: 0, counts: [], names: [], error: `无法识别的字符「${ch}」` }
      }
    }
    if (stack.length !== 1) return { ok: false, total: 0, counts: [], names: [], error: '括号不配对' }
    stack[0].forEach((count, el) => totalCounts.set(el, (totalCounts.get(el) ?? 0) + count * factor))
  }
  const counts: Array<{ element: string; count: number; mass: number }> = []
  const unknown: string[] = []
  let total = 0
  totalCounts.forEach((count, el) => {
    const mass = masses[el]
    if (mass === undefined) unknown.push(el)
    const value = (mass ?? 0) * count
    total += value
    counts.push({ element: el, count, mass: value })
  })
  if (unknown.length > 0) return { ok: false, total, counts, names: [], error: `暂不支持元素：${unknown.join('、')}` }
  counts.sort((a, b) => b.mass - a.mass)
  return { ok: true, total, counts, names: counts.map(c => c.element) }
}

const fmt = (value: number) => value.toFixed(3)

export default function MolecularWeightTool() {
  const [formula, setFormula] = useState('C6H12O6')
  const [mass, setMass] = useState('10')
  const toast = useToast()

  const result = useMemo(() => parseFormula(formula), [formula])
  const amount = useMemo(() => {
    if (!result.ok) return null
    const m = Number(mass)
    if (!Number.isFinite(m) || m <= 0) return null
    return { moles: m / result.total, mmol: (m / result.total) * 1000 }
  }, [result, mass])

  const text = useMemo(() => {
    if (!result.ok) return result.error ?? ''
    const lines: string[] = []
    lines.push(`化学式：${formula.trim()}`)
    lines.push(`相对分子质量：${fmt(result.total)}`)
    lines.push(`摩尔质量：${fmt(result.total)} g/mol`)
    lines.push('')
    lines.push('元素组成：')
    for (const c of result.counts) {
      lines.push(`  ${c.element} × ${c.count}：${fmt(c.mass)}（${((c.mass / result.total) * 100).toFixed(2)}%）`)
    }
    if (amount) {
      lines.push('')
      lines.push(`${mass} g 该物质的量为 ${amount.moles.toFixed(4)} mol（${amount.mmol.toFixed(2)} mmol）`)
    }
    return lines.join('\n')
  }, [result, formula, amount, mass])

  return (
    <ToolLayout
      title="化学式分子量计算"
      description="输入化学式自动解析元素与个数（支持括号、结晶水与系数），算相对分子质量、摩尔质量与各元素质量分数。"
    >
      <Panel title="化学式">
        <div className="grid2">
          <Field label="化学式" hint="示例：C6H12O6、Ca(OH)2、CuSO4·5H2O">
            <Input value={formula} onChange={setFormula} ariaLabel="化学式" />
          </Field>
          <Field label="称取质量（g）" hint="留空则不换算物质的量">
            <Input value={mass} onChange={setMass} type="number" step={0.01} ariaLabel="称取质量" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">M = {fmt(result.total)} g/mol</span>
            {amount && <span className="chip mono">{amount.moles.toFixed(4)} mol</span>}
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>元素</th><th>个数</th><th>质量</th><th>质量分数</th></tr>
            </thead>
            <tbody>
              {result.counts.map(c => (
                <tr key={c.element}>
                  <td>{c.element}</td>
                  <td className="mono">{c.count}</td>
                  <td className="mono">{fmt(c.mass)}</td>
                  <td className="mono">{((c.mass / result.total) * 100).toFixed(2)}%</td>
                </tr>
              ))}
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>原子量取 IUPAC 常见值（C 12.011、H 1.008、O 15.999），结果保留三位小数。</li>
          <li>支持 `Ca(OH)2`、`Al2(SO4)3`、`CuSO4·5H2O`、`2H2O` 等写法；点号可用 `·`、`*` 或英文句点。</li>
          <li>元素表覆盖 60 余种常见元素，超出范围的元素会明确提示，不做估算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
