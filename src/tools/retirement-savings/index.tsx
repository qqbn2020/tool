import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planRetirement } from './retire'

const wan = (value: number): string => (value / 10000).toFixed(1) + ' 万'

export default function RetirementSavingsTool() {
  const [currentAge, setCurrentAge] = useState('34')
  const [retireAge, setRetireAge] = useState('60')
  const [currentSavings, setCurrentSavings] = useState('300000')
  const [monthlySaving, setMonthlySaving] = useState('5000')
  const [preReturnPercent, setPreReturnPercent] = useState('5')
  const [postReturnPercent, setPostReturnPercent] = useState('3')
  const [inflationPercent, setInflationPercent] = useState('2.5')
  const [monthlyExpense, setMonthlyExpense] = useState('8000')
  const [lifeExpectancy, setLifeExpectancy] = useState('85')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planRetirement({
          currentAge: Number(currentAge),
          retireAge: Number(retireAge),
          currentSavings: Number(currentSavings),
          monthlySaving: Number(monthlySaving),
          preReturnPercent: Number(preReturnPercent),
          postReturnPercent: Number(postReturnPercent),
          inflationPercent: Number(inflationPercent),
          monthlyExpense: Number(monthlyExpense),
          lifeExpectancy: Number(lifeExpectancy),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [currentAge, retireAge, currentSavings, monthlySaving, preReturnPercent, postReturnPercent, inflationPercent, monthlyExpense, lifeExpectancy])

  const maxAssets = result.ok ? Math.max(...result.data.yearly.map((item) => item.assets), 1) : 1

  return (
    <ToolLayout title="退休储蓄测算" description="现在开始攒，到退休够不够花？缺口多少、每月该存多少">
      <Panel title="参数">
        <div className="grid2">
          <Field label="当前年龄">
            <Input value={currentAge} onChange={setCurrentAge} ariaLabel="当前年龄" />
          </Field>
          <Field label="计划退休年龄">
            <Input value={retireAge} onChange={setRetireAge} ariaLabel="退休年龄" />
          </Field>
          <Field label="当前已有储蓄（元）">
            <Input value={currentSavings} onChange={setCurrentSavings} ariaLabel="当前储蓄" />
          </Field>
          <Field label="每月存入（元）">
            <Input value={monthlySaving} onChange={setMonthlySaving} ariaLabel="每月存入" />
          </Field>
          <Field label="退休前年化收益（%）">
            <Input value={preReturnPercent} onChange={setPreReturnPercent} ariaLabel="退休前收益率" />
          </Field>
          <Field label="退休后年化收益（%）">
            <Input value={postReturnPercent} onChange={setPostReturnPercent} ariaLabel="退休后收益率" />
          </Field>
          <Field label="通胀率（%）">
            <Input value={inflationPercent} onChange={setInflationPercent} ariaLabel="通胀率" />
          </Field>
          <Field label="退休后月支出（今天的钱）">
            <Input value={monthlyExpense} onChange={setMonthlyExpense} ariaLabel="退休后月支出" />
          </Field>
          <Field label="预期寿命">
            <Input value={lifeExpectancy} onChange={setLifeExpectancy} ariaLabel="预期寿命" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.gap > 0 ? '#dc2626' : '#15803d', border: 'none' }}>
                覆盖率 {result.data.fundedRatio}%
              </span>
              <span className="chip">退休时预计 {wan(result.data.projectedAssets)}</span>
              <span className="chip chip-warn">需要 {wan(result.data.requiredAssets)}</span>
              <span className="chip">{result.data.gap > 0 ? '缺口 ' + wan(result.data.gap) : '盈余 ' + wan(-result.data.gap)}</span>
              {result.data.depletionAge !== null && <span className="chip" style={{ color: 'var(--danger)' }}>约 {result.data.depletionAge} 岁耗尽</span>}
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>现有储蓄复利</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{wan(result.data.savingsGrowth)}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>{result.data.yearsToRetire} 年 × 年化 {preReturnPercent}%</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>每月定投累积</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{wan(result.data.contributionsGrowth)}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>共存入 {wan(Number(monthlySaving) * 12 * result.data.yearsToRetire)}</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>退休时月支出</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.round(result.data.monthlyExpenseAtRetire).toLocaleString()} 元</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>按通胀复利，购买力等同今天的 {monthlyExpense} 元</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>达标所需月存</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.round(result.data.requiredMonthlySaving).toLocaleString()} 元</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>退休期 {result.data.yearsInRetirement} 年</td>
                </tr>
              </tbody>
            </table>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="资产曲线（退休后逐年）">
            <div className="row" style={{ alignItems: 'flex-end', gap: 2, height: 110 }}>
              {result.data.yearly.map((item) => (
                <div key={item.age} style={{ flex: 1 }} title={item.age + ' 岁：' + wan(item.assets)}>
                  <div
                    style={{
                      height: Math.max(2, (item.assets / maxAssets) * 100),
                      background: item.assets > 0 ? '#b45309' : '#dc2626',
                      borderRadius: '2px 2px 0 0',
                    }}
                  />
                </div>
              ))}
            </div>
            <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>
              从 {retireAge} 岁到 {lifeExpectancy} 岁，每根柱子代表一年末的剩余资产
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>累积期按月复利、期初定投；退休后支出按通胀逐年上调，资产按退休后名义收益率增长。</li>
          <li>退休后所需总额用「实际收益率 = (1+名义)/(1+通胀) − 1」折现，等价于年金现值，不是简单地「月支出 × 月数」。</li>
          <li>不含养老金/社保、企业年金、房产变现、大额医疗支出与税；实际请把预计养老金从月支出里扣掉再填。</li>
          <li>收益率是假设值，不是承诺；A 股长期年化 5% 已属乐观，建议同时跑 3% / 5% 两档看区间。</li>
          <li>长寿风险是最大不确定性：把预期寿命调到 90 或 95 再看缺口，比只算到 85 更稳。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
