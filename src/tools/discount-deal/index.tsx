import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Deal {
  price: string
  discount: string
  threshold: string
  off: string
  coupon: string
  shipping: string
}

const emptyDeal = (): Deal => ({ price: '399', discount: '8.5', threshold: '300', off: '50', coupon: '20', shipping: '0' })

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) ? v : 0
}

const calc = (d: Deal) => {
  const price = num(d.price)
  const rate = num(d.discount) > 0 ? num(d.discount) / 10 : 1
  const afterDiscount = price * Math.min(1, rate)
  const threshold = num(d.threshold)
  const off = num(d.off)
  const reached = threshold > 0 && price >= threshold
  const afterFull = reached ? Math.max(0, afterDiscount - off) : afterDiscount
  const coupon = num(d.coupon)
  const afterCoupon = Math.max(0, afterFull - coupon)
  const shipping = num(d.shipping)
  const finalPrice = afterCoupon + shipping
  const saved = price + shipping - finalPrice
  return {
    price,
    afterDiscount,
    reached,
    afterFull,
    coupon,
    shipping,
    finalPrice,
    saved,
    savedRate: price > 0 ? saved / price : 0,
    effectiveRate: price > 0 ? finalPrice / price * 10 : 0,
  }
}

export default function DiscountDealTool() {
  const [a, setA] = useState<Deal>(emptyDeal())
  const [b, setB] = useState<Deal>({ price: '399', discount: '10', threshold: '200', off: '30', coupon: '0', shipping: '0' })
  const toast = useToast()

  const ra = calc(a)
  const rb = calc(b)

  const text = useMemo(() => {
    const lines: string[] = []
    const fmt = (label: string, d: Deal, r: ReturnType<typeof calc>) => {
      lines.push(`${label}`)
      lines.push(`  原价 ${num(d.price).toFixed(2)} 元，折扣 ${num(d.discount) || 10} 折，满 ${num(d.threshold)} 减 ${num(d.off)}，券 ${num(d.coupon)} 元，运费 ${num(d.shipping)} 元`)
      lines.push(`  折后 ${r.afterDiscount.toFixed(2)} 元`)
      lines.push(`  满减：${r.reached ? `已满足，减 ${num(d.off)}` : '未达门槛，不减'}`)
      lines.push(`  券后 ${r.afterFull.toFixed(2)} 元`)
      lines.push(`  到手价 ${r.finalPrice.toFixed(2)} 元（含运费）`)
      lines.push(`  共省 ${r.saved.toFixed(2)} 元，相当于 ${r.effectiveRate.toFixed(2)} 折`)
      lines.push('')
    }
    fmt('方案 A', a, ra)
    fmt('方案 B', b, rb)
    const diff = Math.abs(ra.finalPrice - rb.finalPrice)
    if (diff < 0.01) lines.push('两个方案到手价相同')
    else if (ra.finalPrice < rb.finalPrice) lines.push(`方案 A 更便宜 ${diff.toFixed(2)} 元（相当于再打 ${((ra.finalPrice / rb.finalPrice) * 10).toFixed(2)} 折）`)
    else lines.push(`方案 B 更便宜 ${diff.toFixed(2)} 元（相当于再打 ${((rb.finalPrice / ra.finalPrice) * 10).toFixed(2)} 折）`)
    lines.push('')
    lines.push('提示：满减按商品原价判断门槛，若店铺按折后价计算，请把门槛相应换算后再填。')
    return lines.join('\n')
  }, [a, b, ra, rb])

  const field = (label: string, key: keyof Deal, state: Deal, set: (d: Deal) => void) => (
    <Field label={label}>
      <Input value={state[key]} onChange={v => set({ ...state, [key]: v })} type="number" ariaLabel={label} />
    </Field>
  )

  return (
    <ToolLayout title="折扣满减对比" description="叠加折扣、满减、优惠券与运费算到手价，并对比两个方案哪个更划算。">
      <Panel title="方案 A">
        <div className="grid2">
          {field('原价（元）', 'price', a, setA)}
          {field('折扣（如 8.5 表示 85 折）', 'discount', a, setA)}
          {field('满减门槛（元）', 'threshold', a, setA)}
          {field('满减金额（元）', 'off', a, setA)}
          {field('优惠券（元）', 'coupon', a, setA)}
          {field('运费（元）', 'shipping', a, setA)}
        </div>
        <div className="row" style={{ gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">到手 {ra.finalPrice.toFixed(2)} 元</span>
          <span className="chip mono">省 {ra.saved.toFixed(2)} 元</span>
          <span className="chip mono">{ra.effectiveRate.toFixed(2)} 折</span>
        </div>
      </Panel>

      <Panel title="方案 B">
        <div className="grid2">
          {field('原价（元）', 'price', b, setB)}
          {field('折扣（如 10 表示不打折）', 'discount', b, setB)}
          {field('满减门槛（元）', 'threshold', b, setB)}
          {field('满减金额（元）', 'off', b, setB)}
          {field('优惠券（元）', 'coupon', b, setB)}
          {field('运费（元）', 'shipping', b, setB)}
        </div>
        <div className="row" style={{ gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">到手 {rb.finalPrice.toFixed(2)} 元</span>
          <span className="chip mono">省 {rb.saved.toFixed(2)} 元</span>
          <span className="chip mono">{rb.effectiveRate.toFixed(2)} 折</span>
        </div>
      </Panel>

      <Panel title="对比">
        <table className="data-table">
          <thead><tr><th>项目</th><th>方案 A</th><th>方案 B</th></tr></thead>
          <tbody>
            <tr><td>原价</td><td className="mono">{ra.price.toFixed(2)}</td><td className="mono">{rb.price.toFixed(2)}</td></tr>
            <tr><td>折后</td><td className="mono">{ra.afterDiscount.toFixed(2)}</td><td className="mono">{rb.afterDiscount.toFixed(2)}</td></tr>
            <tr><td>满减是否达标</td><td className="mono">{ra.reached ? '达标' : '未达标'}</td><td className="mono">{rb.reached ? '达标' : '未达标'}</td></tr>
            <tr><td>券后</td><td className="mono">{ra.afterFull.toFixed(2)}</td><td className="mono">{rb.afterFull.toFixed(2)}</td></tr>
            <tr><td>运费</td><td className="mono">{ra.shipping.toFixed(2)}</td><td className="mono">{rb.shipping.toFixed(2)}</td></tr>
            <tr><td><b>到手价</b></td><td className="mono"><b>{ra.finalPrice.toFixed(2)}</b></td><td className="mono"><b>{rb.finalPrice.toFixed(2)}</b></td></tr>
            <tr><td>等效折扣</td><td className="mono">{ra.effectiveRate.toFixed(2)} 折</td><td className="mono">{rb.effectiveRate.toFixed(2)} 折</td></tr>
          </tbody>
        </table>
      </Panel>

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
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>计算顺序：原价 × 折扣 → 满减 → 优惠券 → 加运费，与实际下单顺序一致。</li>
          <li>折扣填 8.5 表示 85 折（即原价 × 0.85），填 10 表示不打折。</li>
          <li>「等效折扣」把最终到手价换算回几折，方便直观比较套餐、预售与直降。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
