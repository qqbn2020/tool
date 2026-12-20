import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))

interface Convergent {
  index: number
  term: bigint
  numerator: bigint
  denominator: bigint
  value: number
  error: number
}

const parseDecimal = (input: string): { num: bigint; den: bigint } | null => {
  const text = input.trim()
  if (!/^-?\d*\.?\d+$/.test(text)) return null
  const negative = text.startsWith('-')
  const raw = negative ? text.slice(1) : text
  const [intPart, fracPart = ''] = raw.split('.')
  const den = 10n ** BigInt(fracPart.length)
  const num = BigInt((intPart || '0') + fracPart)
  return { num: negative ? -num : num, den }
}

export default function ContinuedFractionTool() {
  const [mode, setMode] = useState<'decimal' | 'fraction'>('decimal')
  const [value, setValue] = useState('3.14159265')
  const [num, setNum] = useState('355')
  const [den, setDen] = useState('113')
  const [limit, setLimit] = useState('8')
  const toast = useToast()

  const parsed = useMemo(() => {
    if (mode === 'fraction') {
      if (!/^-?\d+$/.test(num.trim()) || !/^-?\d+$/.test(den.trim())) return null
      if (BigInt(den.trim()) === 0n) return null
      return { num: BigInt(num.trim()), den: BigInt(den.trim()) }
    }
    return parseDecimal(value)
  }, [mode, value, num, den])

  const result = useMemo(() => {
    if (!parsed) return null
    const max = Math.max(1, Math.min(24, Number(limit) || 8))
    let n = parsed.num
    let d = parsed.den
    const sign = n < 0n ? -1n : 1n
    n = n < 0n ? -n : n
    const g = gcd(n, d) === 0n ? 1n : gcd(n, d)
    n /= g
    d /= g

    const terms: bigint[] = []
    let a = n
    let b = d
    while (b !== 0n && terms.length < max) {
      const q = a / b
      terms.push(q)
      const rest = a - q * b
      a = b
      b = rest
    }

    const convergents: Convergent[] = []
    let pPrev = 1n
    let pPrev2 = 0n
    let qPrev = 0n
    let qPrev2 = 1n
    const exact = Number(sign * n) / Number(d)
    terms.forEach((term, index) => {
      const p = term * pPrev + pPrev2
      const q = term * qPrev + qPrev2
      pPrev2 = pPrev
      pPrev = p
      qPrev2 = qPrev
      qPrev = q
      const val = Number(sign * p) / Number(q)
      convergents.push({
        index: index + 1,
        term,
        numerator: sign * p,
        denominator: q,
        value: val,
        error: Math.abs(exact - val),
      })
    })

    return { terms, convergents, reducedNum: sign * n, reducedDen: d, exact }
  }, [parsed, limit])

  const text = useMemo(() => {
    if (!result) return '请输入合法的小数或分数（分母不能为 0）'
    const lines: string[] = []
    const terms = result.terms.map(term => term.toString())
    lines.push(`x = ${result.reducedNum} / ${result.reducedDen} ≈ ${result.exact.toFixed(12)}`)
    lines.push('')
    lines.push('连分数展开：')
    lines.push(`x = [${terms[0]}; ${terms.slice(1).join(', ')}]`)
    lines.push('')
    lines.push('收敛子（逐项取前 n 项得到的最佳有理逼近）：')
    lines.push('n   项      分数              小数            绝对误差')
    for (const item of result.convergents) {
      lines.push(
        `${String(item.index).padEnd(4)} ${item.term.toString().padEnd(7)} ${(item.numerator.toString() + '/' + item.denominator.toString()).padEnd(17)} ${item.value.toFixed(10).padEnd(15)} ${item.error.toExponential(3)}`,
      )
    }
    const best = result.convergents[result.convergents.length - 1]
    if (best) {
      lines.push('')
      lines.push(`最简近似：${best.numerator} / ${best.denominator} ≈ ${best.value.toFixed(10)}`)
    }
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="连分数与有理逼近"
      description="把小数或分数展开成连分数，并逐级列出收敛子——每一级都是该精度下无可超越的最佳有理近似。"
    >
      <Panel title="输入">
        <Field label="类型">
          <Segmented
            value={mode}
            onChange={value => setMode(value as 'decimal' | 'fraction')}
            options={[
              { value: 'decimal', label: '小数' },
              { value: 'fraction', label: '分数' },
            ]}
          />
        </Field>
        {mode === 'decimal' ? (
          <Field label="小数" hint="支持任意位数，按字面精确展开">
            <Input value={value} onChange={setValue} placeholder="3.14159265" ariaLabel="小数" />
          </Field>
        ) : (
          <div className="grid2">
            <Field label="分子">
              <Input value={num} onChange={setNum} placeholder="355" ariaLabel="分子" />
            </Field>
            <Field label="分母">
              <Input value={den} onChange={setDen} placeholder="113" ariaLabel="分母" />
            </Field>
          </div>
        )}
        <Field label="展开项数上限">
          <Input value={limit} onChange={setLimit} type="number" min={1} max={24} ariaLabel="项数上限" />
        </Field>
      </Panel>

      <Panel
        title="结果"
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
        <ResultBox value={text} rows={18} />
      </Panel>

      {result && result.convergents.length > 0 && (
        <Panel title="收敛子">
          <table className="data-table">
            <thead>
              <tr>
                <th>n</th>
                <th>项</th>
                <th>分数</th>
                <th>小数</th>
                <th>绝对误差</th>
              </tr>
            </thead>
            <tbody>
              {result.convergents.map(item => (
                <tr key={item.index}>
                  <td className="mono">{item.index}</td>
                  <td className="mono">{item.term.toString()}</td>
                  <td className="mono">{item.numerator.toString()} / {item.denominator.toString()}</td>
                  <td className="mono">{item.value.toFixed(10)}</td>
                  <td className="mono">{item.error.toExponential(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
