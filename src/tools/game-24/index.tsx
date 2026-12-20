import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Frac {
  n: number
  d: number
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))
const mk = (n: number, d: number): Frac => {
  if (d < 0) return { n: -n, d: -d }
  const g = gcd(n, d) || 1
  return { n: n / g, d: d / g }
}
const add = (a: Frac, b: Frac) => mk(a.n * b.d + b.n * a.d, a.d * b.d)
const sub = (a: Frac, b: Frac) => mk(a.n * b.d - b.n * a.d, a.d * b.d)
const mul = (a: Frac, b: Frac) => mk(a.n * b.n, a.d * b.d)
const div = (a: Frac, b: Frac) => (b.n === 0 ? null : mk(a.n * b.d, a.d * b.n))
const is24 = (f: Frac) => f.d === 1 && f.n === 24

interface Candidate {
  frac: Frac
  expr: string
}

const solve = (nums: number[]) => {
  const results: string[] = []
  const seen = new Set<string>()

  const step = (items: Candidate[]) => {
    if (items.length === 1) {
      if (is24(items[0].frac)) {
        const e = items[0].expr
        const key = e.replace(/[()]/g, '')
        if (!seen.has(key)) {
          seen.add(key)
          results.push(e)
        }
      }
      return
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue
        const a = items[i]
        const b = items[j]
        const rest = items.filter((_, idx) => idx !== i && idx !== j)
        const options: Candidate[] = [
          { frac: add(a.frac, b.frac), expr: `(${a.expr} + ${b.expr})` },
          { frac: mul(a.frac, b.frac), expr: `(${a.expr} × ${b.expr})` },
          { frac: sub(a.frac, b.frac), expr: `(${a.expr} − ${b.expr})` },
        ]
        const d = div(a.frac, b.frac)
        if (d) options.push({ frac: d, expr: `(${a.expr} ÷ ${b.expr})` })
        for (const o of options) step([...rest, o])
      }
    }
  }

  step(nums.map(n => ({ frac: mk(n, 1), expr: String(n) })))
  return results
}

export default function Game24Tool() {
  const [nums, setNums] = useState(['3', '3', '8', '8'])
  const toast = useToast()

  const result = useMemo(() => {
    const parsed = nums.map(n => Number(n))
    if (parsed.some(n => !Number.isFinite(n))) return { ok: false as const, error: '请输入 4 个数字' }
    const solutions = solve(parsed)
    return { ok: true as const, solutions, total: solutions.length }
  }, [nums])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`输入：${nums.join(' , ')}`)
    if (!result.total) {
      lines.push('结论：无解（穷举了所有加减乘除与括号组合）')
      return lines.join('\n')
    }
    lines.push(`共找到 ${result.total} 个解（已去掉括号顺序导致的重复）`)
    lines.push('')
    result.solutions.slice(0, 40).forEach((s, i) => lines.push(`${i + 1}. ${s} = 24`))
    if (result.total > 40) lines.push(`... 其余 ${result.total - 40} 个解省略`)
    return lines.join('\n')
  }, [result, nums])

  return (
    <ToolLayout title="24 点求解器" description="输入四个数字，穷举加减乘除与括号找出所有能得到 24 的算式。">
      <Panel title="四个数字">
        <div className="grid2">
          {nums.map((n, i) => (
            <Field key={i} label={`数字 ${i + 1}`}>
              <Input value={n} onChange={v => setNums(prev => prev.map((x, idx) => (idx === i ? v : x)))} type="number" ariaLabel={`数字 ${i + 1}`} />
            </Field>
          ))}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          {[
            ['3', '3', '8', '8'],
            ['1', '5', '5', '5'],
            ['4', '4', '10', '10'],
            ['1', '2', '3', '4'],
            ['2', '3', '5', '12'],
          ].map(set => (
            <Button key={set.join('')} variant="ghost" onClick={() => setNums(set)}>{set.join(' ')}</Button>
          ))}
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className={result.total ? 'chip chip-ok mono' : 'chip mono'}>
              {result.total ? `${result.total} 个解` : '无解'}
            </span>
          </div>
          {result.total > 0 && (
            <ol className="mono" style={{ marginTop: 10, lineHeight: 2, paddingLeft: 22 }}>
              {result.solutions.slice(0, 12).map((s, i) => (
                <li key={i}>{s} = 24</li>
              ))}
            </ol>
          )}
        </Panel>
      )}

      <Panel
        title="全部解"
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
          <li>用分数精确运算，避免 8 ÷ 3 这类除不尽的情况被浮点误差判错。</li>
          <li>穷举所有「任取两个数做四则运算再放回」的顺序，能覆盖全部括号组合。</li>
          <li>3 3 8 8 的经典解是 8 ÷ (3 − 8 ÷ 3) = 24，只有分数运算才能找到。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
