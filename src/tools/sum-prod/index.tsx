import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const FUNCTIONS: Record<string, (value: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  ln: Math.log,
  lg: Math.log10,
  log2: Math.log2,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  sign: Math.sign,
}

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3, u: 4 }

function tokenize(source: string): string[] {
  const tokens: string[] = []
  let index = 0
  while (index < source.length) {
    const char = source[index]
    if (/\s/.test(char)) {
      index += 1
    } else if (/[0-9.]/.test(char)) {
      let number = ''
      while (index < source.length && /[0-9.]/.test(source[index])) number += source[index++]
      tokens.push(number)
    } else if (/[a-zA-Z_]/.test(char)) {
      let name = ''
      while (index < source.length && /[a-zA-Z0-9_]/.test(source[index])) name += source[index++]
      tokens.push(name.toLowerCase())
    } else if ('+-*/%^()'.includes(char)) {
      tokens.push(char)
      index += 1
    } else {
      throw new Error(`无法识别的字符「${char}」`)
    }
  }
  return tokens
}

function toRpn(tokens: string[]): string[] {
  const output: string[] = []
  const stack: string[] = []
  let previous: string | null = null
  for (const token of tokens) {
    if (/^[0-9.]+$/.test(token) || token === 'n' || token === 'pi' || token === 'e') {
      output.push(token)
    } else if (FUNCTIONS[token]) {
      stack.push(token)
    } else if (token === '(') {
      stack.push(token)
    } else if (token === ')') {
      while (stack.length && stack[stack.length - 1] !== '(') output.push(stack.pop() as string)
      if (!stack.length) throw new Error('括号不匹配')
      stack.pop()
      if (stack.length && FUNCTIONS[stack[stack.length - 1]]) output.push(stack.pop() as string)
    } else {
      let op = token
      const isUnary =
        op === '-' && (previous === null || previous === '(' || PRECEDENCE[previous] !== undefined || FUNCTIONS[previous])
      if (isUnary) op = 'u'
      while (
        stack.length &&
        stack[stack.length - 1] !== '(' &&
        PRECEDENCE[stack[stack.length - 1]] >= PRECEDENCE[op] &&
        op !== '^' &&
        op !== 'u'
      ) {
        output.push(stack.pop() as string)
      }
      stack.push(op)
    }
    previous = token
  }
  while (stack.length) {
    const top = stack.pop() as string
    if (top === '(') throw new Error('括号不匹配')
    output.push(top)
  }
  return output
}

function evaluate(rpn: string[], nValue: number): number {
  const stack: number[] = []
  for (const token of rpn) {
    if (/^[0-9.]+$/.test(token)) {
      stack.push(Number(token))
    } else if (token === 'n') {
      stack.push(nValue)
    } else if (token === 'pi') {
      stack.push(Math.PI)
    } else if (token === 'e') {
      stack.push(Math.E)
    } else if (token === 'u') {
      const value = stack.pop()
      if (value === undefined) throw new Error('表达式不完整')
      stack.push(-value)
    } else if (FUNCTIONS[token]) {
      const value = stack.pop()
      if (value === undefined) throw new Error('表达式不完整')
      stack.push(FUNCTIONS[token](value))
    } else {
      const right = stack.pop()
      const left = stack.pop()
      if (left === undefined || right === undefined) throw new Error('表达式不完整')
      if (token === '+') stack.push(left + right)
      else if (token === '-') stack.push(left - right)
      else if (token === '*') stack.push(left * right)
      else if (token === '/') stack.push(left / right)
      else if (token === '%') stack.push(left % right)
      else stack.push(Math.pow(left, right))
    }
  }
  if (stack.length !== 1) throw new Error('表达式不完整')
  return stack[0]
}

const round = (value: number): string => {
  if (!Number.isFinite(value)) return String(value)
  if (Math.abs(value) >= 1e15 || (value !== 0 && Math.abs(value) < 1e-8)) return value.toExponential(6)
  return String(Number(value.toPrecision(12)))
}

export default function SumProdTool() {
  const [expr, setExpr] = useState('n*n')
  const [from, setFrom] = useState('1')
  const [to, setTo] = useState('100')
  const [mode, setMode] = useState<'sum' | 'prod'>('sum')

  const { value, terms, error, steps } = useMemo(() => {
    const start = Number(from)
    const end = Number(to)
    if (!Number.isInteger(start) || !Number.isInteger(end)) {
      return { value: 0, terms: [] as string[], error: '起止值需为整数', steps: 0 }
    }
    if (end < start) return { value: 0, terms: [], error: '终止值需不小于起始值', steps: 0 }
    if (end - start > 200000) return { value: 0, terms: [], error: '区间过大（上限 20 万次）', steps: 0 }
    try {
      const rpn = toRpn(tokenize(expr))
      let acc = mode === 'sum' ? 0 : 1
      const preview: string[] = []
      for (let k = start; k <= end; k++) {
        const current = evaluate(rpn, k)
        if (!Number.isFinite(current)) throw new Error(`n = ${k} 处无意义（可能除以 0）`)
        acc = mode === 'sum' ? acc + current : acc * current
        if (preview.length < 6) preview.push(`n=${k} → ${round(current)}`)
      }
      return { value: acc, terms: preview, error: '', steps: end - start + 1 }
    } catch (err) {
      return { value: 0, terms: [], error: (err as Error).message, steps: 0 }
    }
  }, [expr, from, to, mode])

  return (
    <ToolLayout title="求和与连乘" description="Σ / Π 表达式求值，支持 n、pi、e 与常用函数，不用 eval">
      <Panel
        title="表达式"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'sum', label: '求和 Σ' },
              { value: 'prod', label: '连乘 Π' },
            ]}
          />
        }
      >
        <Field label="用 n 作为项序号，例如 n、n*n、1/(n*n)、(-1)^n/n、1/2^n">
          <Input value={expr} onChange={setExpr} ariaLabel="表达式" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 14 }}>
          <Field label="从 n =" inline>
            <Input value={from} onChange={setFrom} type="number" ariaLabel="起始值" />
          </Field>
          <Field label="到 n =" inline>
            <Input value={to} onChange={setTo} type="number" ariaLabel="终止值" />
          </Field>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          支持 + − × ÷ % ^、括号、pi、e，函数：sin cos tan asin acos atan sinh cosh tanh ln lg log2 sqrt cbrt abs exp floor ceil round sign
        </p>
      </Panel>

      <Panel title="结果">
        {error ? (
          <p className="faint">{error}</p>
        ) : (
          <div className="stack">
            <div className="mono" style={{ fontSize: 20, fontWeight: 700 }}>
              {mode === 'sum' ? 'Σ' : 'Π'} = {round(value)}
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 140 }}>计算项数</td>
                  <td className="mono">{steps}</td>
                </tr>
                <tr>
                  <td>前几项</td>
                  <td className="mono">{terms.join('，')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
