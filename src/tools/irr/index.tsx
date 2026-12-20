import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, TextBox } from '../../shared/components/Controls'

const npv = (flows: number[], rate: number): number =>
  flows.reduce((sum, flow, index) => sum + flow / (1 + rate) ** index, 0)

const findIrr = (flows: number[]): { rate: number; note: string } => {
  let low = -0.9999
  let high = 10
  const fLow = npv(flows, low)
  const fHigh = npv(flows, high)
  if (fLow * fHigh > 0) return { rate: Number.NaN, note: '在 -99.99% ~ 1000% 区间内没有找到符号变化，可能不存在唯一 IRR' }
  for (let step = 0; step < 200; step++) {
    const mid = (low + high) / 2
    const value = npv(flows, mid)
    if (Math.abs(value) < 1e-9) return { rate: mid, note: '' }
    if (fLow * value <= 0) high = mid
    else low = mid
  }
  return { rate: (low + high) / 2, note: '' }
}

const payback = (flows: number[], rate?: number): { years: number; note: string } => {
  let cumulative = 0
  const discounted = (value: number, index: number) => (rate === undefined ? value : value / (1 + rate) ** index)
  for (let index = 0; index < flows.length; index++) {
    const before = cumulative
    cumulative += discounted(flows[index], index)
    if (index > 0 && before < 0 && cumulative >= 0) {
      const part = -before / (cumulative - before)
      return { years: index - 1 + part, note: '' }
    }
  }
  return { years: Number.NaN, note: '期末累计现金流仍未转正' }
}

const money = (value: number): string =>
  Number.isFinite(value) ? value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'

const SAMPLE = '-100000, 20000, 30000, 40000, 30000, 20000'

interface IrrOut {
  error: string
  value: number
  irr: { rate: number; note: string }
  staticPayback: { years: number; note: string }
  discountedPayback: { years: number; note: string }
  multiple: number
  inflow: number
  outflow: number
  count: number
  total: number
}

export default function IrrTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [rate, setRate] = useState('8')

  const out: IrrOut = useMemo(() => {
    const flows = raw
      .split(/[\s,;、]+/)
      .filter(Boolean)
      .map(Number)
    const empty: IrrOut = {
      error: '',
      value: 0,
      irr: { rate: Number.NaN, note: '' },
      staticPayback: { years: Number.NaN, note: '' },
      discountedPayback: { years: Number.NaN, note: '' },
      multiple: Number.NaN,
      inflow: 0,
      outflow: 0,
      count: 0,
      total: 0,
    }
    if (flows.length < 2 || flows.some((value) => !Number.isFinite(value))) {
      return { ...empty, error: '请填至少两期现金流，纯数字，用逗号或换行分隔（首期为负数为投入）' }
    }
    const discount = Number(rate) / 100
    const value = npv(flows, discount)
    const irr = findIrr(flows)
    const staticPayback = payback(flows)
    const discountedPayback = payback(flows, discount)
    const inflow = flows.reduce((sum, flow) => sum + Math.max(0, flow), 0)
    const outflow = Math.abs(flows.reduce((sum, flow) => sum + Math.min(0, flow), 0))
    const multiple = outflow > 0 ? inflow / outflow : Number.NaN
    return {
      error: '',
      value,
      irr,
      staticPayback,
      discountedPayback,
      multiple,
      inflow,
      outflow,
      count: flows.length,
      total: flows.reduce((sum, flow) => sum + flow, 0),
    }
  }, [raw, rate])

  return (
    <ToolLayout title="IRR 与回收期" description="把「投多少、每年回多少」列成一行，就知道这笔投资按现值算划不划算">
      <Panel title="现金流">
        <Field label="各期现金流（第 0 期为投入，填负数）" hint="例：-100000, 20000, 30000 …">
          <TextBox value={raw} onChange={setRaw} rows={4} placeholder="-100000, 20000, 30000, 40000" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, alignItems: 'flex-end' }}>
          <Field label="折现率" inline hint="%，用于 NPV 与折现回收期">
            <Input value={rate} onChange={setRate} type="number" step={0.5} ariaLabel="折现率" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 190 }}>NPV（折现率 {rate}%）</td>
                  <td className="mono" style={{ color: out.value >= 0 ? 'var(--success)' : 'var(--danger)' }}>{money(out.value)}</td>
                </tr>
                <tr>
                  <td>IRR（内部收益率）</td>
                  <td className="mono">
                    {Number.isFinite(out.irr.rate) ? `${(out.irr.rate * 100).toFixed(2)}%` : '无法确定'}
                    {out.irr.note && <span className="faint">　{out.irr.note}</span>}
                  </td>
                </tr>
                <tr>
                  <td>静态回收期</td>
                  <td className="mono">{Number.isFinite(out.staticPayback.years) ? `${out.staticPayback.years.toFixed(2)} 期` : out.staticPayback.note}</td>
                </tr>
                <tr>
                  <td>折现回收期</td>
                  <td className="mono">
                    {Number.isFinite(out.discountedPayback.years) ? `${out.discountedPayback.years.toFixed(2)} 期` : out.discountedPayback.note}
                  </td>
                </tr>
                <tr>
                  <td>投资倍数</td>
                  <td className="mono">{Number.isFinite(out.multiple) ? `${out.multiple.toFixed(2)}×` : '—'}</td>
                </tr>
                <tr>
                  <td>总现金流入 / 流出</td>
                  <td className="mono">{money(out.inflow)} / {money(out.outflow)}</td>
                </tr>
                <tr>
                  <td>期末净额</td>
                  <td className="mono">{money(out.total)}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="怎么读这几个数">
            <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
              NPV 大于 0 说明按你要求的折现率算下来是赚的；IRR 是让 NPV 归零的那条折现率，可以理解成这笔钱的年化收益率，拿它和融资成本、同类项目比。
              IRR 假设每期回款都能按 IRR 再投出去，现实中往往做不到，所以 IRR 很漂亮但回收期很长、现金流前低后高的项目要打折看。
              多期现金流如果是「先负后正再负」，可能算出多个 IRR，这种情况直接看 NPV 更可靠。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
