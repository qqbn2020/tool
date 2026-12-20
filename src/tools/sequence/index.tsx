import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

type Kind = 'arith' | 'geo' | 'fib' | 'square' | 'triangle' | 'prime'

const KIND_LABEL: Record<Kind, string> = {
  arith: '等差数列',
  geo: '等比数列',
  fib: '斐波那契',
  square: '平方数',
  triangle: '三角数',
  prime: '质数列',
}

const isPrime = (value: number): boolean => {
  if (value < 2) return false
  if (value % 2 === 0) return value === 2
  for (let i = 3; i * i <= value; i += 2) if (value % i === 0) return false
  return true
}

const round = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) > 1e15 || (value !== 0 && Math.abs(value) < 1e-6)) return value.toExponential(6)
  return String(Number(value.toFixed(6)))
}

export default function SequenceTool() {
  const [kind, setKind] = useState<Kind>('arith')
  const [a1, setA1] = useState('1')
  const [d, setD] = useState('3')
  const [q, setQ] = useState('2')
  const [n, setN] = useState('15')
  const toast = useToast()

  const { items, sum, formula, error } = useMemo(() => {
    const count = Number(n)
    if (!Number.isInteger(count) || count < 1 || count > 300) {
      return { items: [] as number[], sum: 0, formula: '', error: '项数需是 1–300 的整数' }
    }
    const first = Number(a1)
    const diff = Number(d)
    const ratio = Number(q)
    const list: number[] = []
    let note = ''

    if (kind === 'arith') {
      if (!Number.isFinite(first) || !Number.isFinite(diff)) return { items: [], sum: 0, formula: '', error: '首项与公差需要是数字' }
      for (let i = 0; i < count; i++) list.push(first + diff * i)
      note = `aₙ = ${round(first)} + (n−1) × ${round(diff)}；Sₙ = n(2a₁+(n−1)d)/2`
    } else if (kind === 'geo') {
      if (!Number.isFinite(first) || !Number.isFinite(ratio)) return { items: [], sum: 0, formula: '', error: '首项与公比需要是数字' }
      for (let i = 0; i < count; i++) list.push(first * Math.pow(ratio, i))
      note = ratio === 1 ? `aₙ = ${round(first)}；Sₙ = n × a₁` : `aₙ = ${round(first)} × ${round(ratio)}^(n−1)；Sₙ = a₁(1−qⁿ)/(1−q)`
    } else if (kind === 'fib') {
      let a = 1
      let b = 1
      for (let i = 0; i < count; i++) {
        list.push(a)
        const next = a + b
        a = b
        b = next
      }
      note = 'a₁ = a₂ = 1，aₙ = aₙ₋₁ + aₙ₋₂'
    } else if (kind === 'square') {
      for (let i = 1; i <= count; i++) list.push(i * i)
      note = 'aₙ = n²；Sₙ = n(n+1)(2n+1)/6'
    } else if (kind === 'triangle') {
      for (let i = 1; i <= count; i++) list.push((i * (i + 1)) / 2)
      note = 'aₙ = n(n+1)/2；Sₙ = n(n+1)(n+2)/6'
    } else {
      let value = 2
      while (list.length < count) {
        if (isPrime(value)) list.push(value)
        value += 1
      }
      note = '按从小到大依次列出质数'
    }

    const total = list.reduce((acc, value) => acc + value, 0)
    return { items: list, sum: total, formula: note, error: '' }
  }, [kind, a1, d, q, n])

  const text = items.join(', ')

  return (
    <ToolLayout title="数列生成器" description="选类型填参数，输出前 n 项、和与通项公式">
      <Panel title="数列类型">
        <Segmented
          value={kind}
          onChange={setKind}
          options={(Object.keys(KIND_LABEL) as Kind[]).map((key) => ({ value: key, label: KIND_LABEL[key] }))}
        />
        <div className="row" style={{ marginTop: 14, gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {(kind === 'arith' || kind === 'geo') && (
            <Field label="首项 a₁" inline>
              <Input value={a1} onChange={setA1} type="number" ariaLabel="首项" />
            </Field>
          )}
          {kind === 'arith' && (
            <Field label="公差 d" inline>
              <Input value={d} onChange={setD} type="number" ariaLabel="公差" />
            </Field>
          )}
          {kind === 'geo' && (
            <Field label="公比 q" inline>
              <Input value={q} onChange={setQ} type="number" ariaLabel="公比" />
            </Field>
          )}
          <Field label="项数 n" inline>
            <Input value={n} onChange={setN} type="number" ariaLabel="项数" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            disabled={!items.length}
            onClick={async () => {
              if (await copyText(text)) toast('已复制数列', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制数列
          </Button>
        }
      >
        {error ? (
          <p className="faint">{error}</p>
        ) : (
          <div className="stack">
            <div style={{ fontSize: 13.5, lineHeight: 1.9, wordBreak: 'break-all' }} className="mono">
              {text}
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 160 }}>类型</td>
                  <td>{KIND_LABEL[kind]}</td>
                </tr>
                <tr>
                  <td>项数</td>
                  <td className="mono">{items.length}</td>
                </tr>
                <tr>
                  <td>首项 / 末项</td>
                  <td className="mono">
                    {round(items[0])} / {round(items[items.length - 1])}
                  </td>
                </tr>
                <tr>
                  <td>前 n 项和</td>
                  <td className="mono">{round(sum)}</td>
                </tr>
                <tr>
                  <td>通项与求和</td>
                  <td>{formula}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
