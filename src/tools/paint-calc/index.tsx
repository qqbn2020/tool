import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

const BUCKETS = [1, 5, 15, 18]

export default function PaintCalcTool() {
  const [length, setLength] = useState('5')
  const [width, setWidth] = useState('4')
  const [height, setHeight] = useState('2.8')
  const [openings, setOpenings] = useState('4')
  const [coats, setCoats] = useState('2')
  const [coverage, setCoverage] = useState('10')
  const [ceiling, setCeiling] = useState<'yes' | 'no'>('yes')
  const [waste, setWaste] = useState('10')

  const out = useMemo(() => {
    const l = Number(length) || 0
    const w = Number(width) || 0
    const h = Number(height) || 0
    const open = Number(openings) || 0
    const c = Number(coats) || 1
    const cov = Number(coverage) || 10
    const wasteRate = (Number(waste) || 0) / 100
    const perimeter = 2 * (l + w)
    const wallGross = perimeter * h
    const wallNet = Math.max(0, wallGross - open)
    const ceilingArea = ceiling === 'yes' ? l * w : 0
    const area = wallNet + ceilingArea
    const paint = (area * c * (1 + wasteRate)) / cov
    const plan = BUCKETS.map((size) => ({ size, count: Math.ceil(paint / size), total: Math.ceil(paint / size) * size }))
      .filter((item) => item.total >= paint)
      .sort((a, b) => a.total - b.total || b.size - a.size)[0]
    return { perimeter, wallGross, wallNet, ceilingArea, area, paint, plan }
  }, [length, width, height, openings, coats, coverage, ceiling, waste])

  return (
    <ToolLayout title="涂料用量计算" description="装修前先算清要买几桶，比工长现场估要靠谱得多">
      <Panel
        title="房间尺寸"
        action={
          <Segmented
            value={ceiling}
            onChange={(value) => setCeiling(value as 'yes' | 'no')}
            options={[
              { value: 'yes', label: '含顶面' },
              { value: 'no', label: '只刷墙' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="长（米）" inline>
            <Input value={length} onChange={setLength} type="number" min={0} step={0.1} ariaLabel="长" />
          </Field>
          <Field label="宽（米）" inline>
            <Input value={width} onChange={setWidth} type="number" min={0} step={0.1} ariaLabel="宽" />
          </Field>
          <Field label="层高（米）" inline>
            <Input value={height} onChange={setHeight} type="number" min={0} step={0.1} ariaLabel="层高" />
          </Field>
          <Field label="门窗面积（㎡）" inline hint="门约 1.7、窗约 1.5，合计填入">
            <Input value={openings} onChange={setOpenings} type="number" min={0} step={0.5} ariaLabel="门窗面积" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="涂刷遍数" inline hint="常见一底两面按 2 遍面漆计">
            <Input value={coats} onChange={setCoats} type="number" min={1} max={4} ariaLabel="遍数" />
          </Field>
          <Field label="涂布率（㎡/L）" inline hint="乳胶漆通常 8–12">
            <Input value={coverage} onChange={setCoverage} type="number" min={1} step={0.5} ariaLabel="涂布率" />
          </Field>
          <Field label="损耗（%）" inline>
            <Input value={waste} onChange={setWaste} type="number" min={0} max={50} ariaLabel="损耗" />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 190 }}>周长</td>
              <td className="mono">{out.perimeter.toFixed(2)} m</td>
            </tr>
            <tr>
              <td>墙面毛面积</td>
              <td className="mono">{out.wallGross.toFixed(2)} ㎡（扣门窗后 {out.wallNet.toFixed(2)} ㎡）</td>
            </tr>
            <tr>
              <td>顶面面积</td>
              <td className="mono">{out.ceilingArea.toFixed(2)} ㎡</td>
            </tr>
            <tr>
              <td>需涂刷总面积</td>
              <td className="mono">{out.area.toFixed(2)} ㎡</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600 }}>所需涂料</td>
              <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>{out.paint.toFixed(2)} L（已含损耗）</td>
            </tr>
            <tr>
              <td>购买建议</td>
              <td className="mono">{out.plan ? `${out.plan.count} 桶 × ${out.plan.size}L = ${out.plan.total}L` : '—'}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="备选规格">
        <ResultBox
          rows={5}
          value={BUCKETS.map((size) => {
            const count = Math.ceil(out.paint / size)
            return `${size}L 装：${count} 桶（共 ${(count * size).toFixed(0)}L，余 ${(count * size - out.paint).toFixed(2)}L）`
          }).join('\n')}
        />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          底漆单独买的话按面漆用量的 1/2 估；同一面墙尽量一次调够，二次补漆容易出现色差。
        </p>
      </Panel>
    </ToolLayout>
  )
}
