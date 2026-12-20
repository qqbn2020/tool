import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Token = { kind: 'num'; value: bigint } | { kind: 'op'; value: string }

const tokenize = (source: string): Token[] => {
  const tokens: Token[] = []
  let index = 0
  while (index < source.length) {
    const char = source[index]
    if (char === ' ' || char === '\t' || char === '\n' || char === ',' || char === '_') {
      index += 1
      continue
    }
    if (/[0-9]/.test(char)) {
      let digits = ''
      while (index < source.length && /[0-9]/.test(source[index])) {
        digits += source[index]
        index += 1
      }
      tokens.push({ kind: 'num', value: BigInt(digits) })
      continue
    }
    if ('+-*/%^!()'.includes(char)) {
      tokens.push({ kind: 'op', value: char })
      index += 1
      continue
    }
    throw new Error(`无法识别的字符「${char}」，只支持整数与 + - * / % ^ ! ( )`)
  }
  return tokens
}

const factorial = (value: bigint): bigint => {
  if (value < 0n) throw new Error('阶乘只支持非负整数')
  if (value > 5000n) throw new Error('阶乘上限 5000!（再加位数就太多了）')
  let result = 1n
  for (let step = 2n; step <= value; step += 1n) result *= step
  return result
}

const evaluate = (source: string): bigint => {
  const tokens = tokenize(source)
  let position = 0

  const peek = (): string | null => {
    const token = tokens[position]
    if (!token) return null
    return token.kind === 'op' ? token.value : '#num'
  }

  const eat = (op: string): boolean => {
    const token = tokens[position]
    if (token && token.kind === 'op' && token.value === op) {
      position += 1
      return true
    }
    return false
  }

  const parseAtom = (): bigint => {
    const token = tokens[position]
    if (!token) throw new Error('表达式不完整')
    let value: bigint
    if (token.kind === 'num') {
      value = token.value
      position += 1
    } else if (token.value === '(') {
      position += 1
      value = parseExpression()
      if (!eat(')')) throw new Error('括号没有闭合')
    } else if (token.value === '-') {
      position += 1
      value = -parseAtom()
    } else {
      throw new Error(`这里不该出现「${token.value}」`)
    }
    while (eat('!')) value = factorial(value)
    return value
  }

  const parsePower = (): bigint => {
    const base = parseAtom()
    if (!eat('^')) return base
    const exponent = parsePower()
    if (exponent < 0n) throw new Error('指数不能为负')
    if (exponent > 100000n) throw new Error('指数上限 100000')
    const digits = base.toString().replace('-', '').length
    if (digits * Number(exponent) > 20000) throw new Error('结果位数会超过 2 万位，换个算法吧')
    return base ** exponent
  }

  const parseTerm = (): bigint => {
    let value = parsePower()
    for (;;) {
      if (eat('*')) value *= parsePower()
      else if (eat('/')) {
        const divisor = parsePower()
        if (divisor === 0n) throw new Error('除数不能为 0')
        value /= divisor
      } else if (eat('%')) {
        const divisor = parsePower()
        if (divisor === 0n) throw new Error('取余的除数不能为 0')
        value %= divisor
      } else return value
    }
  }

  const parseExpression = (): bigint => {
    let value = parseTerm()
    for (;;) {
      if (eat('+')) value += parseTerm()
      else if (eat('-')) value -= parseTerm()
      else return value
    }
  }

  const value = parseExpression()
  if (position !== tokens.length) throw new Error(`表达式末尾有多余内容：${peek() === '#num' ? '数字' : peek()}`)
  return value
}

const grouped = (value: string): string => value.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function BigCalcTool() {
  const [raw, setRaw] = useState('2^100 + 100! / 98!')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      const value = evaluate(raw)
      const text = value.toString()
      const rows: [string, string][] = [
        ['位数', `${text.replace('-', '').length} 位`],
        ['是否负数', value < 0n ? '是' : '否'],
        ['三位分组', grouped(text)],
        ['十六进制', text.replace('-', '').length <= 80 ? `${value < 0n ? '-' : ''}0x${value.toString(16).toUpperCase()}` : '（太长，略）'],
      ]
      return { error: '', text, rows }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '表达式有误', text: '', rows: [] as [string, string][] }
    }
  }, [raw])

  return (
    <ToolLayout title="大整数计算器" description="BigInt 整数运算，2^1000、1000! 这类大数精确到最后一位">
      <Panel
        title="表达式"
        action={
          <Button
            variant="ghost"
            onClick={() => out.text && copyText(out.text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        }
      >
        <Field label="支持 + − × ÷ % ^ ! 与括号" hint="除法向零截断，只算整数；^ 右结合，2^3^2 = 2^9">
          <Input value={raw} onChange={setRaw} placeholder="2^100" ariaLabel="大整数表达式" />
        </Field>
        {out.error ? <p className="faint" style={{ marginTop: 12 }}>{out.error}</p> : <div style={{ marginTop: 12 }}><ResultBox value={out.text} rows={4} /></div>}
      </Panel>

      {!out.error && (
        <Panel title="结果信息">
          <table className="data-table">
            <tbody>
              {out.rows.map(([label, value]) => (
                <tr key={label}>
                  <td style={{ width: 140 }}>{label}</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            例：`100!` 有 158 位，`2^1000` 有 302 位——这些数用 Number 会直接变成 Infinity 或科学计数法丢精度。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
