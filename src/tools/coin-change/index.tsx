import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const DEFAULT_DENOMS = '100, 50, 20, 10, 5, 1, 0.5, 0.1'

const compute = (amount: number, denoms: number[]) => {
  const cents = Math.round(amount * 100)
  let left = cents
  const plan: Array<{ denom: number; count: number }> = []
  for (const d of denoms) {
    const dc = Math.round(d * 100)
    if (dc <= 0) continue
    const count = Math.floor(left / dc)
    if (count > 0) {
      plan.push({ denom: d, count })
      left -= count * dc
    }
  }
  return { plan, left: left / 100, total: plan.reduce((s, p) => s + p.count, 0) }
}

export default function CoinChangeTool() {
  const [amount, setAmount] = useState('87.6')
  const [denoms, setDenoms] = useState(DEFAULT_DENOMS)
  const toast = useToast()

  const result = useMemo(() => {
    const total = Number(amount)
    if (!Number.isFinite(total) || total < 0) return { ok: false as const, error: '金额需为非负数' }
    const list = denoms.split(/[,，\s]+/).map(Number).filter(n => Number.isFinite(n) && n > 0).sort((a, b) => b - a)
    if (list.length === 0) return { ok: false as const, error: '至少填入一种有效面额' }
    const greedy = compute(total, list)
    // 动态规划求最少张数
    const cents = Math.round(total * 100)
    const dp = new Array<number>(cents + 1).fill(Infinity)
    const pick = new Array<number>(cents + 1).fill(-1)
    dp[0] = 0
    for (let i = 1; i <= cents; i++) {
      for (let k = 0; k < list.length; k++) {
        const dc = Math.round(list[k] * 100)
        if (dc <= i && dp[i - dc] + 1 < dp[i]) {
          dp[i] = dp[i - dc] + 1
          pick[i] = k
        }
      }
    }
    const optimalCount = Number.isFinite(dp[cents]) ? dp[cents] : null
    const optimalPlan: Array<{ denom: number; count: number }> = []
    if (optimalCount !== null) {
      let cur = cents
      const counter = new Map<number, number>()
      while (cur > 0) {
        const k = pick[cur]
        counter.set(list[k], (counter.get(list[k]) ?? 0) + 1)
        cur -= Math.round(list[k] * 100)
      }
      for (const d of list) {
        const c = counter.get(d)
        if (c) optimalPlan.push({ denom: d, count: c })
      }
    }
    return {
      ok: true as const,
      greedy, optimalCount, optimalPlan, list,
      greedyCount: greedy.total,
      better: optimalCount !== null && optimalCount < greedy.total,
      total,
    }
  }, [amount, denoms])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`金额 ${result.total.toFixed(2)} 元，面额 ${result.list.join(' / ')}`)
    lines.push('')
    lines.push(`贪心方案：共 ${result.greedyCount} 张/枚`)
    for (const p of result.greedy.plan) lines.push(`  ${p.denom} 元 × ${p.count}`)
    if (result.greedy.left > 0.001) lines.push(`  未能凑整，剩余 ${result.greedy.left.toFixed(2)} 元`)
    lines.push('')
    if (result.optimalCount !== null) {
      lines.push(`最少张数（动态规划）：${result.optimalCount} 张/枚`)
      for (const p of result.optimalPlan) lines.push(`  ${p.denom} 元 × ${p.count}`)
      if (result.better) lines.push('注意：该面额组合下贪心并非最优，DP 方案更少。')
    } else {
      lines.push('当前面额无法凑出该金额')
    }
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="找零方案计算"
      description="按面额给出最少张数的找零方案，并用动态规划核对贪心是否真的最优。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="金额（元）">
            <Input value={amount} onChange={setAmount} type="number" step={0.1} ariaLabel="金额" />
          </Field>
          <Field label="可用面额" hint="逗号或空格分隔，从大到小自动排序">
            <Input value={denoms} onChange={setDenoms} ariaLabel="面额" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="方案对比">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">贪心 {result.greedyCount} 张</span>
            <span className="chip mono">最优 {result.optimalCount ?? '—'} 张</span>
            {result.better && <span className="chip mono">贪心非最优</span>}
          </div>
          <table className="data-table">
            <thead><tr><th>面额</th><th>贪心张数</th><th>最优张数</th></tr></thead>
            <tbody>
              {result.list.map(d => {
                const g = result.greedy.plan.find(p => p.denom === d)?.count ?? 0
                const o = result.optimalPlan.find(p => p.denom === d)?.count ?? 0
                return (
                  <tr key={d}>
                    <td className="mono">{d}</td>
                    <td className="mono">{g}</td>
                    <td className="mono">{o}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>人民币纸硬币面额满足「规范面额系」，贪心一定最优；换成 1、3、4 这类面额贪心就可能多给一张。</li>
          <li>动态规划按「分」为单位做整数运算，避免 0.1 + 0.2 的浮点误差。</li>
          <li>金额上限 10 万元，数值过大时 DP 数组会变长、计算变慢。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
