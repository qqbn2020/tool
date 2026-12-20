import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const BRACKETS = [
  { upTo: 3000, rate: 0.03, deduct: 0 },
  { upTo: 12000, rate: 0.1, deduct: 210 },
  { upTo: 25000, rate: 0.2, deduct: 1410 },
  { upTo: 35000, rate: 0.25, deduct: 2660 },
  { upTo: 55000, rate: 0.3, deduct: 4410 },
  { upTo: 80000, rate: 0.35, deduct: 7160 },
  { upTo: Infinity, rate: 0.45, deduct: 15160 },
]

const money = (value: number): string => value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

interface TaxRow {
  name: string
  value: string
}

interface TaxOut {
  error: string
  taxable: number
  tax: number
  takeHome: number
  burden: number
  bracket: { upTo: number; rate: number; deduct: number }
  monthly: TaxRow[]
}

const EMPTY: TaxOut = {
  error: '',
  taxable: 0,
  tax: 0,
  takeHome: 0,
  burden: 0,
  bracket: { upTo: 0, rate: 0, deduct: 0 },
  monthly: [],
}

export default function SalaryTaxTool() {
  const [gross, setGross] = useState('20000')
  const [insurance, setInsurance] = useState('2400')
  const [extra, setExtra] = useState('2000')
  const [special, setSpecial] = useState('0')

  const out = useMemo<TaxOut>(() => {
    const income = Number(gross)
    const fund = Number(insurance)
    const add = Number(extra)
    const spec = Number(special)
    if (![income, fund, add, spec].every(Number.isFinite)) return { ...EMPTY, error: '请输入数字' }
    const taxable = income - 5000 - fund - add - spec
    const bracket = BRACKETS.find((item) => taxable <= item.upTo) ?? BRACKETS[BRACKETS.length - 1]
    const tax = taxable <= 0 ? 0 : Math.max(0, taxable * bracket.rate - bracket.deduct)
    const takeHome = income - fund - add - spec - tax
    const burden = income > 0 ? (tax / income) * 100 : 0
    return {
      error: '',
      taxable,
      tax,
      takeHome,
      burden,
      bracket,
      monthly: [
        { name: '税前工资', value: money(income) },
        { name: '五险一金（个人）', value: `- ${money(fund)}` },
        { name: '专项附加扣除', value: `- ${money(spec)}` },
        { name: '其他扣除', value: `- ${money(add)}` },
        { name: '应纳税所得额', value: money(Math.max(0, taxable)) },
        { name: '本月个税', value: money(tax) },
        { name: '税后到手', value: money(takeHome) },
      ] satisfies TaxRow[],
    }
  }, [gross, insurance, extra, special])

  return (
    <ToolLayout title="工资个税计算" description="按月度税率表算应缴个税与到手金额；累计预扣法下每月数字会略有浮动">
      <Panel title="输入">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="税前月薪" inline>
            <Input value={gross} onChange={setGross} type="number" min={0} ariaLabel="税前月薪" />
          </Field>
          <Field label="五险一金（个人）" inline hint="含养老、医疗、失业与公积金">
            <Input value={insurance} onChange={setInsurance} type="number" min={0} ariaLabel="五险一金" />
          </Field>
          <Field label="专项附加扣除" inline hint="房贷/租房/子女教育/赡养老人等合计">
            <Input value={special} onChange={setSpecial} type="number" min={0} ariaLabel="专项附加扣除" />
          </Field>
          <Field label="其他扣除" inline hint="企业年金、商业健康险等">
            <Input value={extra} onChange={setExtra} type="number" min={0} ariaLabel="其他扣除" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="计算结果">
          <table className="data-table">
            <tbody>
              {out.monthly.map((row) => (
                <tr key={row.name}>
                  <td style={{ width: 200 }}>{row.name}</td>
                  <td className="mono">{row.value}</td>
                </tr>
              ))}
              <tr>
                <td>适用税率 / 速算扣除数</td>
                <td className="mono">{(out.bracket.rate * 100).toFixed(0)}% / {out.bracket.deduct}</td>
              </tr>
              <tr>
                <td>实际税负率</td>
                <td className="mono">{out.burden.toFixed(2)}%（个税 ÷ 税前工资）</td>
              </tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel title="月度税率表（综合所得换算）">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 200 }}>应纳税所得额</th>
              <th style={{ width: 100 }}>税率</th>
              <th>速算扣除数</th>
            </tr>
          </thead>
          <tbody>
            {BRACKETS.map((item, index) => {
              const lower = index === 0 ? 0 : BRACKETS[index - 1].upTo
              return (
                <tr key={item.rate}>
                  <td className="mono">
                    {lower === 0 ? '不超过 3,000' : item.upTo === Infinity ? `超过 ${money(lower)}` : `${money(lower)} – ${money(item.upTo)}`}
                  </td>
                  <td className="mono">{(item.rate * 100).toFixed(0)}%</td>
                  <td className="mono">{item.deduct}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          这里用的是「月度」简化算法（年度税率表 ÷ 12 换算）。实际企业采用累计预扣法：随累计收入上升，年中某些月份税率会跳档，
          全年总额一致但单月到手有波动。年终奖、劳务报酬、股权激励另按各自规则，本工具不涉及。
        </p>
      </Panel>
    </ToolLayout>
  )
}
