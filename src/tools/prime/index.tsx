import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './prime.module.css'

type Mode = 'check' | 'range' | 'factor'

const isPrime = (value: number): boolean => {
  if (!Number.isInteger(value) || value < 2) return false
  if (value % 2 === 0) return value === 2
  if (value % 3 === 0) return value === 3
  for (let divisor = 5; divisor * divisor <= value; divisor += 6) {
    if (value % divisor === 0 || value % (divisor + 2) === 0) return false
  }
  return true
}

function factorize(value: number): { primes: { prime: number; power: number }[]; leftover: number } {
  let rest = value
  const primes: { prime: number; power: number }[] = []
  for (let divisor = 2; divisor * divisor <= rest; divisor++) {
    if (rest % divisor !== 0) continue
    let power = 0
    while (rest % divisor === 0) {
      rest /= divisor
      power++
    }
    primes.push({ prime: divisor, power })
  }
  return { primes, leftover: rest }
}

function formatFactor(value: number): { text: string; divisorCount: number; divisorSum: number } {
  if (!Number.isInteger(value) || value < 2) {
    return { text: '仅支持 ≥ 2 的整数', divisorCount: 0, divisorSum: 0 }
  }
  const { primes, leftover } = factorize(value)
  const parts = primes.map(({ prime, power }) => (power === 1 ? `${prime}` : `${prime}^${power}`))
  if (leftover > 1) parts.push(`${leftover}`)
  const divisorCount = [...primes, ...(leftover > 1 ? [{ prime: leftover, power: 1 }] : [])].reduce(
    (acc, item) => acc * (item.power + 1),
    1,
  )
  const divisorSum = [...primes, ...(leftover > 1 ? [{ prime: leftover, power: 1 }] : [])].reduce(
    (acc, item) => acc * ((Math.pow(item.prime, item.power + 1) - 1) / (item.prime - 1)),
    1,
  )
  return { text: parts.join(' × '), divisorCount, divisorSum }
}

export default function PrimeTool() {
  const [mode, setMode] = useState<Mode>('check')
  const [single, setSingle] = useState('97')
  const [from, setFrom] = useState('2')
  const [to, setTo] = useState('200')
  const toast = useToast()

  const { output, extra, error } = useMemo(() => {
    if (mode === 'check') {
      const value = Number(single.trim())
      if (!Number.isInteger(value) || value < 0) return { output: '', extra: [] as string[], error: '请输入非负整数' }
      if (value > 1e15) return { output: '', extra: [], error: '请小于 1e15' }
      if (value < 2) return { output: `${value} 既不是质数也不是合数`, extra: [], error: '' }
      const prime = isPrime(value)
      const { divisorCount } = formatFactor(value)
      return {
        output: prime ? `${value} 是质数` : `${value} 不是质数（合数）`,
        extra: prime
          ? ['约数只有 1 和自身', `平方根约 ${Math.sqrt(value).toFixed(4)}`]
          : [
              `质因数分解：${formatFactor(value).text}`,
              `约数个数：${divisorCount}`,
              `是否为偶数：${value % 2 === 0 ? '是' : '否'}`,
            ],
        error: '',
      }
    }
    if (mode === 'range') {
      const start = Math.floor(Number(from.trim()))
      const end = Math.floor(Number(to.trim()))
      if (!Number.isFinite(start) || !Number.isFinite(end)) return { output: '', extra: [], error: '请输入整数区间' }
      if (start < 0 || end < start) return { output: '', extra: [], error: '区间需满足 0 ≤ 起点 ≤ 终点' }
      if (end - start > 200000) return { output: '', extra: [], error: '区间跨度请小于 20 万' }
      const list: number[] = []
      for (let value = Math.max(2, start); value <= end; value++) if (isPrime(value)) list.push(value)
      return {
        output: list.join(' '),
        extra: [`共 ${list.length} 个质数`, `区间 ${start} - ${end}`],
        error: '',
      }
    }
    const value = Number(single.trim())
    if (!Number.isInteger(value) || value < 2) return { output: '', extra: [], error: '请输入 ≥ 2 的整数' }
    const info = formatFactor(value)
    if (info.text.startsWith('仅支持')) return { output: '', extra: [], error: info.text }
    return {
      output: `${value} = ${info.text}`,
      extra: [`约数个数：${info.divisorCount}`, `约数之和：${info.divisorSum}`],
      error: '',
    }
  }, [mode, single, from, to])

  return (
    <ToolLayout
      title="质数工具"
      description="判断一个数是否质数、列出区间内的所有质数、做质因数分解并给出约数信息"
    >
      <Panel
        title="计算方式"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'check', label: '判定质数' },
              { value: 'range', label: '区间质数' },
              { value: 'factor', label: '质因数分解' },
            ]}
          />
        }
      >
        {mode === 'range' ? (
          <div className={styles.row2}>
            <Input value={from} onChange={setFrom} type="number" ariaLabel="区间起点" />
            <span className="faint">到</span>
            <Input value={to} onChange={setTo} type="number" ariaLabel="区间终点" />
          </div>
        ) : (
          <Input value={single} onChange={setSingle} type="number" ariaLabel="待计算的整数" />
        )}
        <div className={styles.quick}>
          {['97', '1001', '104729', '2026'].map((value) => (
            <button key={value} type="button" className="chip" onClick={() => setSingle(value)}>
              {value}
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.result}>{output || '—'}</div>
        )}
        {extra.length > 0 && (
          <div className={styles.extra}>
            {extra.map((item) => (
              <span key={item} className="chip">
                {item}
              </span>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
