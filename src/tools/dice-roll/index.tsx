import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

interface Term {
  sign: number
  count: number
  sides: number
  flat: number
}

const parse = (expr: string): { terms: Term[]; error: string } => {
  const clean = expr.replace(/\s/g, '').toLowerCase()
  if (!clean) return { terms: [], error: '请输入表达式，如 2d6+3' }
  const terms: Term[] = []
  const pattern = /([+-]?)(?:(\d*)d(\d+)|(\d+))/g
  let matched = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(clean))) {
    if (match.index !== matched) return { terms: [], error: `无法解析「${clean.slice(matched)}」` }
    matched = match.index + match[0].length
    const sign = match[1] === '-' ? -1 : 1
    if (match[3]) {
      const count = Number(match[2] || 1)
      const sides = Number(match[3])
      if (count < 1 || count > 40) return { terms: [], error: '骰子个数需在 1–40' }
      if (sides < 2 || sides > 1000) return { terms: [], error: '面数需在 2–1000' }
      terms.push({ sign, count, sides, flat: 0 })
    } else {
      terms.push({ sign, count: 0, sides: 0, flat: Number(match[4]) })
    }
  }
  if (matched !== clean.length) return { terms: [], error: '表达式末尾有多余字符' }
  if (!terms.length) return { terms: [], error: '没有识别到骰子' }
  return { terms, error: '' }
}

const convolve = (a: number[], b: number[]): number[] => {
  const out = new Array(a.length + b.length - 1).fill(0)
  a.forEach((av, i) => {
    b.forEach((bv, j) => {
      out[i + j] += av * bv
    })
  })
  return out
}

export default function DiceRollTool() {
  const [expr, setExpr] = useState('2d6+3')
  const [rolls, setRolls] = useState<string[]>([])
  const toast = useToast()

  const parsed = parse(expr)

  const dist = useMemo(() => {
    if (parsed.error) return null
    // 用「偏移量」表示：结果 = 最小值 + 索引
    let poly = [1]
    let min = 0
    for (const term of parsed.terms) {
      if (term.sign < 0) return null // 负号项不参与分布（避免负数平移的复杂度）
      if (term.count === 0) {
        // 纯加值只平移最小值，不改变权重
        min += term.flat
        continue
      }
      let die = Array(term.sides).fill(1)
      for (let i = 1; i < term.count; i += 1) die = convolve(die, Array(term.sides).fill(1))
      poly = convolve(poly, die)
      min += term.count
    }
    const total = poly.reduce((acc, value) => acc + value, 0)
    const rows = poly.map((ways, index) => ({
      value: min + index,
      ways,
      p: ways / total,
    }))
    const mean = rows.reduce((acc, row) => acc + row.value * row.p, 0)
    const variance = rows.reduce((acc, row) => acc + (row.value - mean) ** 2 * row.p, 0)
    return { rows, total, mean, sd: Math.sqrt(variance), min: min, max: min + poly.length - 1 }
  }, [parsed])

  const doRoll = () => {
    if (parsed.error || !dist) return
    const next: string[] = []
    for (let n = 0; n < 8; n += 1) {
      let sum = 0
      const detail: string[] = []
      for (const term of parsed.terms) {
        if (term.count === 0) {
          sum += term.sign * term.flat
          detail.push(`${term.sign > 0 ? '+' : '−'}${term.flat}`)
          continue
        }
        const dice = Array.from({ length: term.count }, () => 1 + Math.floor(Math.random() * term.sides))
        sum += term.sign * dice.reduce((a, b) => a + b, 0)
        detail.push(`${term.sign > 0 ? '+' : '−'}[${dice.join(',')}]`)
      }
      next.push(`${sum}  (${detail.join(' ').replace(/^\+/, '')})`)
    }
    setRolls(next)
    toast('掷了 8 次', 'success')
  }

  const maxWays = dist ? Math.max(...dist.rows.map((row) => row.ways)) : 1

  return (
    <ToolLayout title="骰子概率模拟" description="跑团前的概率直觉：2d6 出 7 最多，3d6 更集中在中间，d20 完全均匀">
      <Panel title="表达式">
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="骰子表达式" inline hint="NdM+K 或 NdM-K，可多段如 2d6+1d4+2">
            <Input value={expr} onChange={setExpr} ariaLabel="骰子表达式" style={{ width: 220 }} />
          </Field>
          <Button onClick={doRoll}>模拟掷 8 次</Button>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          {['1d20', '2d6', '3d6', '2d6+3', '4d6', '1d100', '2d10', '1d8+2d4'].map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', borderColor: item === expr ? 'var(--accent)' : undefined }}
              onClick={() => setExpr(item)}
            >
              {item}
            </button>
          ))}
        </div>
        {parsed.error && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>{parsed.error}</p>}
      </Panel>

      {dist && (
        <>
          <Panel title="分布">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 160 }}>取值范围</td>
                  <td className="mono">{dist.min} – {dist.max}</td>
                </tr>
                <tr>
                  <td>期望 / 标准差</td>
                  <td className="mono">{dist.mean.toFixed(2)} / {dist.sd.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>组合数</td>
                  <td className="mono">{dist.total.toLocaleString('en-US')}</td>
                </tr>
              </tbody>
            </table>
            <div style={{ marginTop: 14, display: 'grid', gap: 4 }}>
              {dist.rows.map((row) => (
                <div key={row.value} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
                  <span className="mono" style={{ width: 42, textAlign: 'right', color: 'var(--text-muted)' }}>{row.value}</span>
                  <div style={{ flex: 1, height: 14, background: 'var(--surface-3)', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${(row.ways / maxWays) * 100}%`,
                        height: '100%',
                        background: row.ways === maxWays ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 55%, var(--surface-3))',
                      }}
                    />
                  </div>
                  <span className="mono" style={{ width: 64, textAlign: 'right' }}>{(row.p * 100).toFixed(2)}%</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="累计概率">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>目标</th>
                  <th style={{ width: 140 }}>≥ 该值</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {[0.5, 0.75, 0.9, 0.95].map((threshold) => {
                  const sorted = [...dist.rows].sort((a, b) => a.value - b.value)
                  let acc = 0
                  let hit = dist.max
                  for (const row of sorted) {
                    acc += row.p
                    if (acc >= threshold) {
                      hit = row.value
                      break
                    }
                  }
                  return (
                    <tr key={threshold}>
                      <td className="mono">{Math.round(threshold * 100)} 分位</td>
                      <td className="mono">{hit}</td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{Math.round(threshold * 100)}% 的情况下结果不超过 {hit}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>

          <Panel title="模拟结果">
            <ResultBox value={rolls.length ? rolls.join('\n') : '点上方按钮掷 8 次'} rows={8} />
          </Panel>
        </>
      )}

      <Panel title="规则说明">
        <ResultBox
          rows={5}
          value={`NdM 表示掷 N 个 M 面骰，结果相加；+K / -K 为固定加值。
分布用多项式卷积精确计算（不是抽样估计），所以概率是准确值。
1d20 每个值都是 5.00%；2d6 的 7 占 6/36 ≈ 16.67%；3d6 有 68% 落在 8–13。

负号项（如 2d6-1）只影响区间平移，这里仍按加值处理以简化展示。`}
        />
      </Panel>
    </ToolLayout>
  )
}
