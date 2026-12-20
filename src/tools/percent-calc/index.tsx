import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const trim = (value: number, digits = 4): string => {
  if (!Number.isFinite(value)) return '—'
  const rounded = Number(value.toFixed(digits))
  return rounded.toLocaleString('en-US', { maximumFractionDigits: digits })
}

interface PercentRow {
  name: string
  value: string
  note: string
}

interface PercentOut {
  error: string
  rows: PercentRow[]
  chain: string
  loss: string
}

const EMPTY: PercentOut = { error: '', rows: [], chain: '', loss: '' }

export default function PercentCalcTool() {
  const [a, setA] = useState('120')
  const [b, setB] = useState('150')
  const [rate, setRate] = useState('15')

  const out = useMemo<PercentOut>(() => {
    const left = Number(a)
    const right = Number(b)
    const pct = Number(rate)
    if (![left, right, pct].every((value) => Number.isFinite(value))) return { ...EMPTY, error: '请输入数字' }
    const rows: PercentRow[] = [
      { name: 'A 是 B 的', value: right === 0 ? '—' : `${trim((left / right) * 100)}%`, note: '占比 = A ÷ B' },
      { name: 'B 比 A 多', value: left === 0 ? '—' : `${trim(((right - left) / left) * 100)}%`, note: '相对变化（基数 A）' },
      { name: 'A 比 B 少', value: right === 0 ? '—' : `${trim(((left - right) / right) * 100)}%`, note: '相对变化（基数 B）' },
      { name: '百分点差', value: `${trim((left / 100 - right / 100) * 100)} 个百分点`, note: '百分比之间相减用百分点' },
      { name: `A 增加 ${rate}%`, value: trim(left * (1 + pct / 100)), note: '常用于涨价、加价' },
      { name: `A 减少 ${rate}%`, value: trim(left * (1 - pct / 100)), note: '常用于打折、降价' },
      { name: `A 的 ${rate}%`, value: trim((left * pct) / 100), note: '提成、税费' },
      { name: `A ÷ ${rate}%`, value: pct === 0 ? '—' : trim(left / (pct / 100)), note: '已知部分求总量' },
      { name: `跌 ${rate}% 后回本需涨`, value: pct >= 100 || pct <= 0 ? '—' : `${trim((pct / (100 - pct)) * 100)}%`, note: '跌 50% 要涨 100% 才回本' },
    ]
    const chain = left * (1 + pct / 100) * (1 - pct / 100)
    return { error: '', rows, chain: trim(chain), loss: trim(left - chain) }
  }, [a, b, rate])

  return (
    <ToolLayout title="百分比计算器" description="“涨了 15% 再跌 15%” 不等于回到原值——这里一眼看明白差多少">
      <Panel title="输入">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="数值 A" inline>
            <Input value={a} onChange={setA} type="number" ariaLabel="数值 A" />
          </Field>
          <Field label="数值 B" inline>
            <Input value={b} onChange={setB} type="number" ariaLabel="数值 B" />
          </Field>
          <Field label="百分比（%）" inline hint="用于增减与提成">
            <Input value={rate} onChange={setRate} type="number" ariaLabel="百分比" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="结果">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 200 }}>计算</th>
                <th>结果</th>
                <th style={{ width: 240 }}>说明</th>
              </tr>
            </thead>
            <tbody>
              {out.rows.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td className="mono">{row.value}</td>
                  <td className="faint" style={{ fontSize: 12.5 }}>{row.note}</td>
                </tr>
              ))}
              <tr>
                <td>先涨后跌同一比例</td>
                <td className="mono">{out.chain}（少了 {out.loss}）</td>
                <td className="faint" style={{ fontSize: 12.5 }}>乘法不交换于百分比增减</td>
              </tr>
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
