import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

// 把 "3x^2-2x+1" 解析成系数数组（下标即次数）
function parsePoly(source: string): number[] | string {
  const text = source.replace(/\s+/g, '').replace(/X/g, 'x').replace(/\*\*/g, '^')
  if (!text) return '多项式为空'
  const terms = text.replace(/-/g, '+-').split('+').filter(Boolean)
  const coeffs: number[] = []
  for (const term of terms) {
    const match = /^([+-]?)(\d*\.?\d*)(x(?:\^(\d+))?)?$/.exec(term)
    if (!match) return `无法解析：${term}`
    const sign = match[1] === '-' ? -1 : 1
    const numText = match[2]
    const hasX = Boolean(match[3])
    if (!numText && !hasX) return `无法解析：${term}`
    let coefficient = sign * (numText === '' || numText === '.' ? 1 : Number(numText))
    if (!Number.isFinite(coefficient)) return `系数无效：${term}`
    const power = hasX ? Number(match[4] ?? 1) : 0
    if (!Number.isInteger(power) || power < 0) return `次数无效：${term}`
    coeffs[power] = (coeffs[power] ?? 0) + coefficient
  }
  return coeffs
}

const trim = (coeffs: number[]) => {
  const copy = [...coeffs]
  while (copy.length > 1 && Math.abs(copy[copy.length - 1]) < 1e-12) copy.pop()
  return copy.length ? copy : [0]
}

const degree = (coeffs: number[]) => {
  for (let i = coeffs.length - 1; i >= 0; i--) if (Math.abs(coeffs[i]) > 1e-12) return i
  return 0
}

function add(a: number[], b: number[], sign = 1) {
  const out = new Array(Math.max(a.length, b.length)).fill(0)
  for (let i = 0; i < out.length; i++) out[i] = (a[i] ?? 0) + sign * (b[i] ?? 0)
  return trim(out)
}

function mul(a: number[], b: number[]) {
  const out = new Array(a.length + b.length - 1).fill(0)
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j]
  return trim(out)
}

function divide(a: number[], b: number[]) {
  const divisorDegree = degree(b)
  if (Math.abs(b[divisorDegree]) < 1e-12) return null
  const quotient = new Array(Math.max(1, degree(a) - divisorDegree + 1)).fill(0)
  let remainder = trim(a)
  let guard = 0
  while (degree(remainder) >= divisorDegree && guard++ < 200) {
    const shift = degree(remainder) - divisorDegree
    const factor = remainder[degree(remainder)] / b[divisorDegree]
    quotient[shift] += factor
    for (let i = 0; i <= divisorDegree; i++) remainder[i + shift] -= factor * b[i]
    remainder = trim(remainder)
    if (remainder.every(value => Math.abs(value) < 1e-12)) break
  }
  return { quotient: trim(quotient), remainder: trim(remainder) }
}

function format(coeffs: number[]) {
  const deg = degree(coeffs)
  const parts: string[] = []
  for (let power = deg; power >= 0; power--) {
    const value = coeffs[power] ?? 0
    if (Math.abs(value) < 1e-12) continue
    const abs = Math.abs(value)
    const num = Number.isInteger(abs) ? String(abs) : String(Number(abs.toFixed(10)))
    let body = power === 0 ? num : power === 1 ? `${num === '1' ? '' : num}x` : `${num === '1' ? '' : num}x^${power}`
    if (value < 0) parts.push('- ' + body)
    else parts.push(parts.length ? '+ ' + body : body)
  }
  return parts.length ? parts.join(' ') : '0'
}

const evaluate = (coeffs: number[], x: number) => coeffs.reduce((sum, value, power) => sum + value * x ** power, 0)

const derivative = (coeffs: number[]) => trim(coeffs.map((value, power) => (power === 0 ? 0 : value * power)).slice(1))

const emptyResult = (error: string) => ({
  error: error as string | null,
  main: '',
  degA: 0,
  degB: 0,
  aText: '',
  bText: '',
  da: '',
  valueA: null as number | null,
  valueB: null as number | null,
  x: 0,
})

export default function PolynomialTool() {
  const [left, setLeft] = useState('3x^2 - 2x + 1')
  const [right, setRight] = useState('x - 4')
  const [op, setOp] = useState('add')
  const [xValue, setXValue] = useState('2')

  const result = useMemo(() => {
    const a = parsePoly(left)
    const b = parsePoly(right)
    if (typeof a === 'string') return emptyResult('第一个多项式：' + a)
    if (typeof b === 'string') return emptyResult('第二个多项式：' + b)
    let main = ''
    if (op === 'add') main = format(add(a, b))
    else if (op === 'sub') main = format(add(a, b, -1))
    else if (op === 'mul') main = format(mul(a, b))
    else {
      const divided = divide(a, b)
      if (!divided) return emptyResult('除数不能为零多项式')
      main = `${format(divided.quotient)}　余　${format(divided.remainder)}`
    }
    const x = Number(xValue)
    return {
      error: null as string | null,
      main,
      degA: degree(a),
      degB: degree(b),
      aText: format(a),
      bText: format(b),
      da: format(derivative(a)),
      valueA: Number.isFinite(x) ? evaluate(a, x) : null,
      valueB: Number.isFinite(x) ? evaluate(b, x) : null,
      x,
    }
  }, [left, right, op, xValue])

  const report = useMemo(() => {
    if (result.error) return result.error
    return [
      `A = ${result.aText}　（${result.degA} 次）`,
      `B = ${result.bText}　（${result.degB} 次）`,
      `运算结果：${result.main}`,
      `A 的导数：A' = ${result.da}`,
      result.valueA === null ? '' : `A(${result.x}) = ${Number(result.valueA.toFixed(10))}`,
      result.valueB === null ? '' : `B(${result.x}) = ${Number(result.valueB.toFixed(10))}`,
    ]
      .filter(Boolean)
      .join('\n')
  }, [result])

  return (
    <ToolLayout
      title="多项式运算"
      description="两个多项式做加减乘与带余除法，顺带求值与求导，输入写法支持 3x^2 与 -x"
    >
      <Panel title="表达式">
        <div className="grid2">
          <Field label="多项式 A" hint="如 3x^2 - 2x + 1">
            <Input value={left} onChange={setLeft} placeholder="3x^2 - 2x + 1" />
          </Field>
          <Field label="多项式 B" hint="如 x - 4">
            <Input value={right} onChange={setRight} placeholder="x - 4" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="运算">
            <Select
              value={op}
              onChange={setOp}
              options={[
                { value: 'add', label: 'A + B' },
                { value: 'sub', label: 'A − B' },
                { value: 'mul', label: 'A × B' },
                { value: 'div', label: 'A ÷ B（带余式）' },
              ]}
            />
          </Field>
          <Field label="求值点 x">
            <Input value={xValue} onChange={setXValue} type="number" step={0.5} />
          </Field>
        </div>
      </Panel>

      {result.error ? (
        <Panel title="错误">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <div className="mono" style={{ fontSize: 17, padding: '6px 0 12px', wordBreak: 'break-all' }}>{result.main}</div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>A</th>
                  <td className="mono">
                    {result.aText}（{result.degA} 次）
                  </td>
                  <th>B</th>
                  <td className="mono">
                    {result.bText}（{result.degB} 次）
                  </td>
                </tr>
                <tr>
                  <th>A′</th>
                  <td className="mono">{result.da}</td>
                  <th>求值</th>
                  <td className="mono">
                    A({result.x}) = {result.valueA === null ? '—' : Number(result.valueA.toFixed(10))}　B({result.x}) ={' '}
                    {result.valueB === null ? '—' : Number(result.valueB.toFixed(10))}
                  </td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={7} />
          </Panel>
        </>
      )}

      <Panel title="输入写法">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持 `x^3`、`x`（等于 x^1）、常数项；`-x` 视为系数 −1，`2x` 视为 2·x。</li>
          <li>`x**2` 会自动转成 `x^2`，大写的 `X` 也会当成变量。</li>
          <li>同类项会自动合并，例如 `x + x^2 + 2x` 结果为 `x^2 + 3x`。</li>
          <li>除法是带余除法：结果形如「商 余 余式」，当余式为 0 说明整除。</li>
          <li>求导按幂法则逐项计算，只做一阶导数。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

