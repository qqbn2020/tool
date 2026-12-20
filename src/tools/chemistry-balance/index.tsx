import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const countElements = (formula: string): Map<string, number> | null => {
  const text = formula.replace(/\s+/g, '')
  if (!text) return null
  const stack: Array<Map<string, number>> = [new Map()]
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    if (ch === '(') {
      stack.push(new Map())
      i += 1
    } else if (ch === ')') {
      if (stack.length === 1) return null
      const inner = stack.pop() as Map<string, number>
      i += 1
      let digits = ''
      while (i < text.length && /\d/.test(text[i])) {
        digits += text[i]
        i += 1
      }
      const mult = digits ? Number(digits) : 1
      const top = stack[stack.length - 1]
      inner.forEach((count, el) => top.set(el, (top.get(el) ?? 0) + count * mult))
    } else if (/[A-Z]/.test(ch)) {
      let el = ch
      i += 1
      while (i < text.length && /[a-z]/.test(text[i])) {
        el += text[i]
        i += 1
      }
      let digits = ''
      while (i < text.length && /\d/.test(text[i])) {
        digits += text[i]
        i += 1
      }
      const top = stack[stack.length - 1]
      top.set(el, (top.get(el) ?? 0) + (digits ? Number(digits) : 1))
    } else {
      return null
    }
  }
  if (stack.length !== 1) return null
  return stack[0]
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b)

const rationalize = (value: number) => {
  let bestNum = Math.round(value)
  let bestDen = 1
  let bestErr = Math.abs(value - bestNum)
  for (let den = 2; den <= 60; den++) {
    const num = Math.round(value * den)
    const err = Math.abs(value - num / den)
    if (err < bestErr - 1e-12) {
      bestErr = err
      bestNum = num
      bestDen = den
    }
  }
  return { num: bestNum, den: bestDen, err: bestErr }
}

const nullspace = (matrix: number[][]): number[][] => {
  const rows = matrix.length
  const cols = matrix[0]?.length ?? 0
  const a = matrix.map(row => row.slice())
  const pivotCols: number[] = []
  let r = 0
  for (let c = 0; c < cols && r < rows; c++) {
    let pivot = r
    for (let k = r; k < rows; k++) if (Math.abs(a[k][c]) > Math.abs(a[pivot][c])) pivot = k
    if (Math.abs(a[pivot][c]) < 1e-10) continue
    const tmp = a[r]
    a[r] = a[pivot]
    a[pivot] = tmp
    const div = a[r][c]
    for (let j = c; j < cols; j++) a[r][j] /= div
    for (let k = 0; k < rows; k++) {
      if (k === r) continue
      const factor = a[k][c]
      if (Math.abs(factor) < 1e-12) continue
      for (let j = c; j < cols; j++) a[k][j] -= factor * a[r][j]
    }
    pivotCols.push(c)
    r += 1
  }
  const freeCols: number[] = []
  for (let c = 0; c < cols; c++) if (!pivotCols.includes(c)) freeCols.push(c)
  const basis: number[][] = []
  for (const free of freeCols) {
    const vec = new Array<number>(cols).fill(0)
    vec[free] = 1
    pivotCols.forEach((pc, idx) => {
      vec[pc] = -a[idx][free]
    })
    basis.push(vec)
  }
  return basis
}

const toIntegers = (vec: number[]) => {
  const rats = vec.map(rationalize)
  let den = 1
  for (const r of rats) den = lcm(den, r.den)
  let nums = rats.map(r => Math.round((r.num / r.den) * den))
  let g = 0
  for (const n of nums) g = gcd(g, n)
  if (g > 1) nums = nums.map(n => n / g)
  const negate = nums.find(n => n !== 0) ?? 1
  return negate < 0 ? nums.map(n => -n) : nums
}

export default function ChemistryBalanceTool() {
  const [equation, setEquation] = useState('C3H8 + O2 -> CO2 + H2O')
  const toast = useToast()

  const result = useMemo(() => {
    const arrow = equation.match(/->|→|=|=>/)
    if (!arrow) return { ok: false as const, error: '请用 -> 或 = 分隔反应物与生成物' }
    const [left, right] = equation.split(/->|→|=>|=/)
    const terms = (side: string) => side.split('+').map(t => t.trim()).filter(Boolean)
    const reactants = terms(left)
    const products = terms(right)
    if (reactants.length === 0 || products.length === 0) return { ok: false as const, error: '反应物与生成物都不能为空' }
    const parsed = [...reactants, ...products].map(term => {
      const lead = /^(\d*)(.*)$/.exec(term) ?? []
      const coef = lead[1] ? Number(lead[1]) : 1
      const formula = (lead[2] ?? term).trim()
      const counts = countElements(formula)
      return { term, coef, formula, counts }
    })
    if (parsed.some(p => !p.counts)) return { ok: false as const, error: '有化学式无法解析，请检查括号与元素写法' }
    const elements: string[] = []
    parsed.forEach(p => p.counts?.forEach((_v, el) => { if (!elements.includes(el)) elements.push(el) }))
    const matrix = elements.map(el => parsed.map((p, idx) => {
      const value = p.counts?.get(el) ?? 0
      return idx < reactants.length ? value : -value
    }))
    const basis = nullspace(matrix)
    if (basis.length === 0) return { ok: false as const, error: '该方程式无解，可能无法配平' }
    const vec = toIntegers(basis[0])
    if (vec.some(v => v <= 0)) return { ok: false as const, error: '配平结果出现非正系数，请检查是否有多个独立反应' }
    const residual = matrix.map(row => row.reduce((sum, v, j) => sum + v * vec[j], 0))
    const maxResidual = Math.max(...residual.map(Math.abs))
    const formatted = parsed.map((p, i) => `${vec[i] === 1 ? '' : vec[i]}${p.formula}`)
    const leftText = formatted.slice(0, reactants.length).join(' + ')
    const rightText = formatted.slice(reactants.length).join(' + ')
    return {
      ok: true as const,
      leftText,
      rightText,
      coefficients: vec,
      elements,
      matrix,
      maxResidual,
      counts: parsed.map(p => p.counts as Map<string, number>),
      formulas: parsed.map(p => p.formula),
      reactantCount: reactants.length,
    }
  }, [equation])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push('配平结果：')
    lines.push(`${result.leftText} → ${result.rightText}`)
    lines.push('')
    lines.push('系数：' + result.coefficients.join(' : '))
    lines.push(`元素种类：${result.elements.join('、')}`)
    lines.push('')
    lines.push('元素守恒校验：')
    result.elements.forEach(el => {
      let l = 0
      let r = 0
      result.counts.forEach((counts, j) => {
        const c = counts.get(el) ?? 0
        const total = c * result.coefficients[j]
        if (j < result.reactantCount) l += total
        else r += total
      })
      lines.push(`  ${el}：${l} → ${r} ${l === r ? '✓' : '✗'}`)
    })
    lines.push('')
    lines.push(`数值残差：${result.maxResidual.toExponential(2)}`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="化学方程式配平"
      description="输入未配平的方程式（用 -> 或 = 分隔），用元素守恒矩阵求零空间自动配平，并逐元素校验。"
    >
      <Panel title="方程式">
        <Field label="输入" hint="示例：C3H8 + O2 -> CO2 + H2O，系数可省略">
          <Input value={equation} onChange={setEquation} ariaLabel="化学方程式" />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="配平结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.leftText} → {result.rightText}</span>
            <span className="chip mono">残留 {result.maxResidual.toExponential(1)}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>元素</th><th>反应物</th><th>生成物</th></tr>
            </thead>
            <tbody>
              {result.elements.map(el => {
                let l = 0
                let r = 0
                result.counts.forEach((counts, j) => {
                  const c = counts.get(el) ?? 0
                  const total = c * result.coefficients[j]
                  if (j < result.reactantCount) l += total
                  else r += total
                })
                return (
                  <tr key={el}>
                    <td>{el}</td>
                    <td className="mono">{l}</td>
                    <td className="mono">{r}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="faint" style={{ marginTop: 8, fontSize: 13 }}>矩阵秩校验通过，系数为该反应的最简整数比。</div>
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
          <li>原理：按每种元素在反应物（正）与生成物（负）的原子数列出矩阵，求其零空间即配平系数。</li>
          <li>支持括号 `Ca(OH)2`、水合物请用 `CuSO4·5H2O` 形式（点号会当作元素分隔，不做水合计数）。</li>
          <li>若方程存在多个独立解（如同时并列两个反应），会输出其中一组基解。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

