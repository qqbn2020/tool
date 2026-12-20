import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const money = (value: number): string => value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

interface BillRow {
  name: string
  value: string
  note?: string
}

interface BillOut {
  error: string
  rows: BillRow[]
  finalTotal: number
  perPerson: number
  collected: number
  count: number
}

const EMPTY: BillOut = { error: '', rows: [], finalTotal: 0, perPerson: 0, collected: 0, count: 1 }

export default function BillSplitTool() {
  const [total, setTotal] = useState('486')
  const [people, setPeople] = useState('5')
  const [tip, setTip] = useState('10')
  const [discount, setDiscount] = useState('88')
  const [rounding, setRounding] = useState<'cent' | 'yuan' | 'up10'>('cent')

  const out = useMemo<BillOut>(() => {
    const amount = Number(total)
    const count = Math.floor(Number(people))
    const tipRate = Number(tip)
    const discountRate = Number(discount)
    if (![amount, count, tipRate, discountRate].every(Number.isFinite)) return { ...EMPTY, error: '请输入数字' }
    if (count < 1) return { ...EMPTY, error: '人数至少 1 人' }
    const afterDiscount = amount * (Math.min(100, Math.max(0, discountRate)) / 100)
    const tipValue = afterDiscount * (Math.max(0, tipRate) / 100)
    const finalTotal = afterDiscount + tipValue
    const perPersonRaw = finalTotal / count
    const perPerson =
      rounding === 'cent'
        ? Math.round(perPersonRaw * 100) / 100
        : rounding === 'yuan'
          ? Math.round(perPersonRaw)
          : Math.ceil(perPersonRaw / 10) * 10
    const collected = perPerson * count
    const rows: BillRow[] = [
      { name: '原价', value: money(amount) },
      { name: `折扣 ${discountRate}%`, value: money(afterDiscount), note: `减 ${money(amount - afterDiscount)}` },
      { name: `小费 ${tipRate}%`, value: money(tipValue) },
      { name: '应付合计', value: money(finalTotal) },
      { name: '人均（精确）', value: money(perPersonRaw) },
      { name: '人均（取整后）', value: money(perPerson) },
      { name: '实际收取', value: money(collected), note: `差额 ${money(collected - finalTotal)}` },
    ]
    return { error: '', rows, finalTotal, perPerson, collected, count }
  }, [total, people, tip, discount, rounding])

  return (
    <ToolLayout title="账单分账与小费" description="打完折再加小费，按人数平摊并处理除不尽的零头">
      <Panel
        title="输入"
        action={
          <Segmented
            value={rounding}
            onChange={(value) => setRounding(value as 'cent' | 'yuan' | 'up10')}
            options={[
              { value: 'cent', label: '精确到分' },
              { value: 'yuan', label: '取整元' },
              { value: 'up10', label: '向上取 10 元' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="账单总额" inline>
            <Input value={total} onChange={setTotal} type="number" min={0} ariaLabel="账单总额" />
          </Field>
          <Field label="人数" inline>
            <Input value={people} onChange={setPeople} type="number" min={1} ariaLabel="人数" />
          </Field>
          <Field label="折扣（%）" inline hint="88 表示 8.8 折">
            <Input value={discount} onChange={setDiscount} type="number" min={0} max={100} ariaLabel="折扣" />
          </Field>
          <Field label="小费（%）" inline hint="国内一般 0">
            <Input value={tip} onChange={setTip} type="number" min={0} ariaLabel="小费" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="分账明细">
          <table className="data-table">
            <tbody>
              {out.rows.map((row) => (
                <tr key={row.name}>
                  <td style={{ width: 200 }}>
                    {row.name}
                    {row.note && <div className="faint" style={{ fontSize: 12 }}>{row.note}</div>}
                  </td>
                  <td className="mono">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            不想有人多摊：{out.count === 1 ? '单人账单一笔付清即可' : `${out.count - 1} 人各付 ${money(out.perPerson)}，最后一位付 ${money(out.collected - out.perPerson * (out.count - 1))}，刚好凑齐 ${money(out.collected)}`}。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
