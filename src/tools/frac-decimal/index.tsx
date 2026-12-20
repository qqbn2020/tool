import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const gcdBig = (a: bigint, b: bigint): bigint => {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

const pow10 = (n: number): bigint => 10n ** BigInt(n)

const simplify = (num: bigint, den: bigint): [bigint, bigint] => {
  if (den === 0n) return [num, den]
  const sign = den < 0n ? -1n : 1n
  const divisor = gcdBig(num, den)
  return [(num / divisor) * sign, (den / divisor) * sign]
}

interface DecimalResult {
  text: string
  integerPart: string
  nonRepeating: string
  repeating: string
  cycleStart: number
}

const fractionToDecimal = (numerator: number, denominator: number): DecimalResult => {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) throw new Error('请输入数字')
  if (denominator === 0) throw new Error('分母不能为 0')
  const negative = numerator * denominator < 0
  let num = Math.abs(numerator)
  const den = Math.abs(denominator)
  const integer = Math.floor(num / den)
  let remainder = num - integer * den
  const digits: number[] = []
  const seen = new Map<number, number>()
  let cycleStart = -1
  let guard = 0
  while (remainder !== 0 && guard < 3000) {
    if (seen.has(remainder)) {
      cycleStart = seen.get(remainder) as number
      break
    }
    seen.set(remainder, digits.length)
    remainder *= 10
    digits.push(Math.floor(remainder / den))
    remainder %= den
    guard += 1
  }
  const nonRepeating = digits.slice(0, cycleStart === -1 ? digits.length : cycleStart).join('')
  const repeating = cycleStart === -1 ? '' : digits.slice(cycleStart).join('')
  const sign = negative ? '-' : ''
  const text = repeating
    ? `${sign}${integer}.${nonRepeating}(${repeating})（循环节长度 ${repeating.length}）`
    : `${sign}${integer}${nonRepeating ? `.${nonRepeating}` : ''}`
  return { text, integerPart: `${sign}${integer}`, nonRepeating, repeating, cycleStart }
}

interface FractionResult {
  numerator: bigint
  denominator: bigint
  steps: string
}

const decimalToFraction = (raw: string): FractionResult => {
  const cleaned = raw.trim().replace(/,/g, '')
  if (!cleaned) throw new Error('请输入小数')
  const percent = cleaned.endsWith('%')
  let text = percent ? cleaned.slice(0, -1) : cleaned
  let tailRepeating = ''
  if (text.endsWith('...')) {
    const body = text.slice(0, -3)
    tailRepeating = body[body.length - 1] ?? ''
    text = body.slice(0, -1)
  }
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:\((\d+)\))?$/.exec(text)
  if (!match) throw new Error('无法识别的小数格式，示例：0.25、0.1(6)、1.234')
  const sign = match[1] === '-' ? -1n : 1n
  const intPart = match[2] || '0'
  const nonRepeat = match[3] ?? ''
  const repeat = match[4] ?? tailRepeating
  const steps: string[] = []
  let numerator: bigint
  let denominator: bigint
  if (repeat) {
    const k = nonRepeat.length
    const m = repeat.length
    numerator = BigInt(intPart) * pow10(k) * (pow10(m) - 1n) + BigInt(nonRepeat || '0') * (pow10(m) - 1n) + BigInt(repeat)
    denominator = pow10(k) * (pow10(m) - 1n)
    steps.push(`循环节记法：整数部分 ${intPart}，不循环位 ${k} 位，循环节 ${repeat}（${m} 位）`)
    steps.push(`x = ${intPart}.${nonRepeat}(${repeat}) → 分子 = 整数×10^${k}×(${10n ** BigInt(m)}−1) + 不循环位×(${10n ** BigInt(m)}−1) + 循环节`)
  } else {
    numerator = BigInt(`${intPart}${nonRepeat}` || '0')
    denominator = pow10(nonRepeat.length)
    steps.push(nonRepeat.length === 0 ? '整数没有小数位，直接写成分母 1' : `小数点后 ${nonRepeat.length} 位 → 分母 ${denominator}`)
  }
  numerator *= sign
  if (percent) {
    denominator *= 100n
    steps.push('带 % 号 → 分母再乘 100')
  }
  const [num, den] = simplify(numerator, denominator)
  steps.push(`约分后：${num} / ${den}`)
  return { numerator: num, denominator: den, steps: steps.join('\n') }
}

const continuedFraction = (numerator: number, denominator: number): number[] => {
  const terms: number[] = []
  let a = Math.trunc(numerator)
  let b = Math.trunc(denominator)
  let guard = 0
  while (b !== 0 && guard < 50) {
    terms.push(Math.trunc(a / b))
    const remainder = a % b
    a = b
    b = remainder
    guard += 1
  }
  return terms
}

export default function FracDecimalTool() {
  const [mode, setMode] = useState<'frac' | 'dec'>('frac')
  const [num, setNum] = useState('1')
  const [den, setDen] = useState('7')
  const [decText, setDecText] = useState('0.1(6)')

  const fracOut = useMemo(() => {
    try {
      const n = Number(num)
      const d = Number(den)
      const decimal = fractionToDecimal(n, d)
      const [sn, sd] = simplify(BigInt(Math.trunc(n)), BigInt(Math.trunc(d)))
      const terms = continuedFraction(Math.trunc(n), Math.trunc(d))
      return { error: '', decimal, reduced: `${sn} / ${sd}`, terms }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '计算失败', decimal: null, reduced: '', terms: [] as number[] }
    }
  }, [num, den])

  const decOut = useMemo(() => {
    try {
      return { error: '', result: decimalToFraction(decText) }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '计算失败', result: null }
    }
  }, [decText])

  return (
    <ToolLayout title="分数与小数互转" description="分数转小数会标出循环节，循环小数也能精确还原成最简分数">
      <Panel
        title="方向"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'frac', label: '分数 → 小数' },
              { value: 'dec', label: '小数 → 分数' },
            ]}
          />
        }
      >
        {mode === 'frac' ? (
          <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Field label="分子" inline>
              <Input value={num} onChange={setNum} type="number" ariaLabel="分子" />
            </Field>
            <Field label="分母" inline>
              <Input value={den} onChange={setDen} type="number" ariaLabel="分母" />
            </Field>
          </div>
        ) : (
          <Field label="小数，支持 0.25、0.1(6)、0.333...、12.5%" hint="括号内表示循环节">
            <Input value={decText} onChange={setDecText} ariaLabel="小数" />
          </Field>
        )}
      </Panel>

      {mode === 'frac' ? (
        <Panel title="结果">
          {fracOut.error || !fracOut.decimal ? (
            <p className="faint">{fracOut.error}</p>
          ) : (
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 200 }}>小数值</td>
                  <td className="mono">{fracOut.decimal.text}</td>
                </tr>
                <tr>
                  <td>整数部分</td>
                  <td className="mono">{fracOut.decimal.integerPart}</td>
                </tr>
                <tr>
                  <td>不循环部分 / 循环节</td>
                  <td className="mono">
                    {fracOut.decimal.nonRepeating || '（无）'} / {fracOut.decimal.repeating || '（无，有限小数）'}
                  </td>
                </tr>
                <tr>
                  <td>约分后分数</td>
                  <td className="mono">{fracOut.reduced}</td>
                </tr>
                <tr>
                  <td>连分数展开</td>
                  <td className="mono">{fracOut.terms.length ? `[${fracOut.terms.join('; ')}]` : '—'}</td>
                </tr>
              </tbody>
            </table>
          )}
        </Panel>
      ) : (
        <Panel title="结果">
          {decOut.error || !decOut.result ? (
            <p className="faint">{decOut.error}</p>
          ) : (
            <>
              <div className="mono" style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>
                {decOut.result.numerator.toString()} / {decOut.result.denominator.toString()}
              </div>
              <pre style={{ margin: 0, padding: 14, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                {decOut.result.steps}
              </pre>
            </>
          )}
        </Panel>
      )}
    </ToolLayout>
  )
}
