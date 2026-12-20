import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const trailingZeros = (n: number) => {
  // n! 末尾零个数 = Σ floor(n / 5^k)
  let count = 0
  let p = 5
  while (p <= n) {
    count += Math.floor(n / p)
    p *= 5
  }
  return count
}

const digitCount = (n: number) => {
  // n! 位数 = floor(log10(n!) ) + 1，用 Kamenetsky 公式避免大数
  if (n < 2) return 1
  const lgamma = (x: number) => {
    // Stirling 级数，x >= 2 时精度足够
    return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + 1 / (12 * x) - 1 / (360 * x ** 3)
  }
  return Math.floor(lgamma(n + 1) / Math.LN10) + 1
}

const primeFactors = (n: number) => {
  const out: [number, number][] = []
  let x = n
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) {
      let e = 0
      while (x % d === 0) {
        x /= d
        e++
      }
      out.push([d, e])
    }
  }
  if (x > 1) out.push([x, 1])
  return out
}

export default function FactorialTrailingTool() {
  const [nText, setNText] = useState('100')
  const toast = useToast()

  const n = Math.floor(Number(nText))
  const valid = Number.isFinite(n) && n >= 0 && n <= 1e9

  const info = useMemo(() => {
    if (!valid) return null
    const zeros = trailingZeros(n)
    const digits = digitCount(n)
    const squareroot = Math.sqrt(2 * Math.PI * n) * Math.pow(n / Math.E, n)
    return { zeros, digits, squareroot, factors: primeFactors(zeros || 1) }
  }, [n, valid])

  const exact = useMemo(() => {
    if (!valid || n > 170) return null
    let acc = 1n
    for (let i = 2; i <= n; i++) acc *= BigInt(i)
    return acc.toString()
  }, [n, valid])

  const text = useMemo(() => {
    if (!info) return '请输入 0 到 1,000,000,000 之间的整数'
    const lines: string[] = []
    lines.push(`${n}! 的十进制位数：${info.digits}`)
    lines.push(`末尾零个数：${info.zeros}`)
    lines.push(`斯特林近似：${info.squareroot.toExponential(6)}`)
    const exactDigits = exact ? exact.length : null
    if (exactDigits !== null) {
      lines.push(`精确计算位数：${exactDigits}`)
      lines.push(`位数误差：${info.digits - exactDigits}`)
    }
    lines.push('')
    lines.push('末尾零来自 10 = 2 × 5，2 的个数远多于 5，只需数 5 的因子：')
    let p = 5
    const terms: string[] = []
    while (p <= n) {
      terms.push(`floor(${n}/${p}) = ${Math.floor(n / p)}`)
      p *= 5
    }
    if (!terms.length) terms.push('n < 5，没有 5 的因子，故为 0')
    terms.forEach(t => lines.push(`  ${t}`))
    lines.push(`合计 ${info.zeros} 个 5，因此末尾有 ${info.zeros} 个零`)
    if (exact) lines.push(`\n精确值：${exact}`)
    else if (n > 170) lines.push('\n（超过 170! 后超出双精度浮点整数表示范围，仅给出位数与尾零）')
    return lines.join('\n')
  }, [info, exact, n])

  return (
    <ToolLayout title="阶乘位数与尾零" description="不展开阶乘，直接算 n! 的十进制位数、末尾零个数并对照斯特林近似。">
      <Panel title="输入">
        <Field label="n" hint="0 – 1,000,000,000；n ≤ 170 时同时给出精确值">
          <Input value={nText} onChange={setNText} type="number" min={0} step={1} ariaLabel="n" />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {[5, 10, 20, 50, 100, 170, 1000].map(v => (
            <Button key={v} variant="ghost" onClick={() => setNText(String(v))}>{v}!</Button>
          ))}
        </div>
        {!valid && <div style={{ marginTop: 8, color: 'var(--danger)' }}>请输入 0 到 1,000,000,000 之间的整数</div>}
      </Panel>

      {info && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{info.digits} 位</span>
            <span className="chip mono">尾零 {info.zeros} 个</span>
            <span className="chip mono">≈ {info.squareroot.toExponential(4)}</span>
            {exact && <span className="chip mono">精确位数 {exact.length}</span>}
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
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>末尾零个数 = ⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ + …，因为每个 5 与一个 2 配成一个 10。</li>
          <li>位数用 Stirling 级数求 ln(n!) 再换底，n 很大时也不会溢出。</li>
          <li>170! 约为 7.26 × 10^306，已接近双精度上限；再大就只能用位数与尾零描述。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
