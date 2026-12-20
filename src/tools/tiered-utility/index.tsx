import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Tier {
  limit: string
  price: string
}

const PRESETS: Record<'power' | 'water', { name: string; unit: string; tiers: Tier[] }> = {
  power: {
    name: '居民阶梯电价',
    unit: 'kWh',
    tiers: [
      { limit: '180', price: '0.558' },
      { limit: '180', price: '0.608' },
      { limit: '0', price: '0.858' },
    ],
  },
  water: {
    name: '居民阶梯水价',
    unit: 'm³',
    tiers: [
      { limit: '20', price: '2.47' },
      { limit: '10', price: '3.6' },
      { limit: '0', price: '7.2' },
    ],
  },
}

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) && v >= 0 ? v : 0
}

export default function TieredUtilityTool() {
  const [kind, setKind] = useState<'power' | 'water'>('power')
  const [usage, setUsage] = useState('260')
  const [tiers, setTiers] = useState<Tier[]>(PRESETS.power.tiers)
  const toast = useToast()

  const switchKind = (k: 'power' | 'water') => {
    setKind(k)
    setTiers(PRESETS[k].tiers)
  }

  const preset = PRESETS[kind]

  const result = useMemo(() => {
    let remain = num(usage)
    const rows: { label: string; used: number; price: number; cost: number }[] = []
    let idx = 0
    for (const t of tiers) {
      if (remain <= 0) break
      const limit = num(t.limit)
      const price = num(t.price)
      const used = limit === 0 ? remain : Math.min(remain, limit)
      if (used <= 0) continue
      rows.push({ label: limit === 0 ? `第 ${idx + 1} 档（超出部分）` : `第 ${idx + 1} 档（0 – ${limit}）`, used, price, cost: used * price })
      remain -= used
      idx++
    }
    const total = rows.reduce((a, b) => a + b.cost, 0)
    const usedTotal = rows.reduce((a, b) => a + b.used, 0)
    return { rows, total, usedTotal, avg: usedTotal > 0 ? total / usedTotal : 0 }
  }, [usage, tiers])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`${preset.name}：本月用量 ${num(usage)} ${preset.unit}`)
    lines.push('')
    lines.push('分段明细：')
    for (const r of result.rows) {
      lines.push(`  ${r.label}\t${r.used} ${preset.unit} × ${r.price.toFixed(3)} 元 = ${r.cost.toFixed(2)} 元`)
    }
    lines.push('')
    lines.push(`合计费用：${result.total.toFixed(2)} 元`)
    lines.push(`平均单价：${result.avg.toFixed(4)} 元 / ${preset.unit}`)
    lines.push('')
    const yearly = result.total * 12
    lines.push(`按当前用量估算全年：${yearly.toFixed(2)} 元`)
    if (result.rows.length > 1) {
      lines.push('')
      lines.push('说明：跨档后新用量按更高单价计费，只有超出前一档的部分才涨价，不会整笔涨价。')
    }
    return lines.join('\n')
  }, [usage, result, preset])

  const update = (i: number, key: keyof Tier, value: string) =>
    setTiers(prev => prev.map((t, idx) => (idx === i ? { ...t, [key]: value } : t)))

  return (
    <ToolLayout title="阶梯水电价计算" description="按阶梯用量分段计价，给出各档电量、费用与平均单价。">
      <Panel title="类型">
        <Segmented
          value={kind}
          onChange={v => switchKind(v as 'power' | 'water')}
          options={[
            { value: 'power', label: '阶梯电价' },
            { value: 'water', label: '阶梯水价' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 10 }}>
          <Field label={`本月用量（${preset.unit}）`}>
            <Input value={usage} onChange={setUsage} type="number" min={0} ariaLabel="用量" />
          </Field>
        </div>
      </Panel>

      <Panel title="阶梯设置">
        <div className="stack">
          {tiers.map((t, i) => (
            <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="faint" style={{ width: 90 }}>第 {i + 1} 档</span>
              <Input
                value={t.limit}
                onChange={v => update(i, 'limit', v)}
                type="number"
                placeholder="本档上限（0 表示不限）"
                ariaLabel={`第 ${i + 1} 档上限`}
                style={{ width: 200 }}
              />
              <Input
                value={t.price}
                onChange={v => update(i, 'price', v)}
                type="number"
                step={0.001}
                placeholder="单价（元）"
                ariaLabel={`第 ${i + 1} 档单价`}
                style={{ width: 160 }}
              />
              <Button variant="ghost" onClick={() => setTiers(prev => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))}>
                删除
              </Button>
            </div>
          ))}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => setTiers(prev => [...prev, { limit: '0', price: '' }])}>添加一档</Button>
          <Button variant="ghost" onClick={() => setTiers(PRESETS[kind].tiers)}>恢复默认阶梯</Button>
        </div>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">合计 {result.total.toFixed(2)} 元</span>
          <span className="chip mono">平均 {result.avg.toFixed(4)} 元/{preset.unit}</span>
          <span className="chip mono">{result.rows.length} 档</span>
        </div>
      </Panel>

      <Panel title="分段明细">
        <table className="data-table">
          <thead><tr><th>档位</th><th>用量</th><th>单价</th><th>费用</th></tr></thead>
          <tbody>
            {result.rows.map((r, i) => (
              <tr key={i}>
                <td>{r.label}</td>
                <td className="mono">{r.used} {preset.unit}</td>
                <td className="mono">{r.price.toFixed(3)}</td>
                <td className="mono">{r.cost.toFixed(2)} 元</td>
              </tr>
            ))}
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>默认值仅是常见示例（电价 0.558 / 0.608 / 0.858 元，水价 2.47 / 3.6 / 7.2 元），请按当地公示价修改。</li>
          <li>末档「上限 0」表示不限量，超出前面各档的用量都按该档单价计。</li>
          <li>居民用电常按年累计计量，若你所在地区按年结算，请把用量与档位上限换算成年度值。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
