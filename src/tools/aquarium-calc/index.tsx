import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) && v > 0 ? v : 0
}

export default function AquariumTool() {
  const [len, setLen] = useState('60')
  const [wid, setWid] = useState('30')
  const [hei, setHei] = useState('36')
  const [substrate, setSubstrate] = useState('3')
  const [thick, setThick] = useState('5')
  const [unit, setUnit] = useState<'cm' | 'inch'>('cm')
  const [roomTemp, setRoomTemp] = useState('18')
  const [targetTemp, setTargetTemp] = useState('26')
  const toast = useToast()

  const r = useMemo(() => {
    const factor = unit === 'cm' ? 1 : 2.54
    const L = num(len) * factor
    const W = num(wid) * factor
    const H = num(hei) * factor
    const glass = num(thick) / 10
    const innerL = Math.max(0, L - 2 * glass)
    const innerW = Math.max(0, W - 2 * glass)
    const innerH = Math.max(0, H - glass) // 底部一块玻璃
    const grossLiters = (L * W * H) / 1000
    const innerLiters = (innerL * innerW * innerH) / 1000
    const subDepth = Math.min(num(substrate), H / 2)
    const subLiters = (innerL * innerW * subDepth) / 1000
    const waterLiters = Math.max(0, innerLiters - subLiters)
    const decor = waterLiters * 0.1
    const livestock = waterLiters - decor
    const glassVolume = (L * W * H - innerL * innerW * innerH) / 1000
    const glassWeight = glassVolume * 2.5 // kg，玻璃密度 2.5 g/cm³
    const waterWeight = waterLiters * 1.0 // 淡水 1 kg/L，海水 1.025
    const subWeight = subLiters * 1.6
    const totalWeight = glassWeight + waterWeight + subWeight
    const heater = Math.max(25, Math.ceil((livestock * (num(targetTemp) - num(roomTemp)) * 1.2) / 25) * 25)
    const filterFlow = Math.round(livestock * 6)
    const turnover = filterFlow / Math.max(1, livestock)
    const weeklyChange = Math.max(10, Math.round(livestock * 0.2))
    const fishCm = Math.floor(livestock / 4) // 每 4 L 水养 1 cm 鱼
    return {
      grossLiters, innerLiters, waterLiters, livestock, subLiters, glassWeight, waterWeight, subWeight,
      totalWeight, heater, filterFlow, turnover, weeklyChange, fishCm, glass,
    }
  }, [len, wid, hei, substrate, thick, unit, roomTemp, targetTemp])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`外形尺寸：${len} × ${wid} × ${hei} ${unit}（玻璃厚 ${r.glass} cm）`)
    lines.push(`毛容积：${r.grossLiters.toFixed(1)} L`)
    lines.push(`内壁容积：${r.innerLiters.toFixed(1)} L`)
    lines.push(`底砂体积：${r.subLiters.toFixed(1)} L`)
    lines.push(`实际水量：${r.waterLiters.toFixed(1)} L（扣除底砂）`)
    lines.push(`可用于鱼的空间：${r.livestock.toFixed(1)} L（再扣 10% 造景）`)
    lines.push('')
    lines.push('重量：')
    lines.push(`  玻璃：${r.glassWeight.toFixed(1)} kg`)
    lines.push(`  水：${r.waterWeight.toFixed(1)} kg`)
    lines.push(`  底砂：${r.subWeight.toFixed(1)} kg`)
    lines.push(`  合计约 ${r.totalWeight.toFixed(1)} kg（含缸体自重，未含柜子）`)
    lines.push('')
    lines.push('设备建议：')
    lines.push(`  加热棒：${r.heater} W（室温 ${roomTemp}℃ → 目标 ${targetTemp}℃，按水量与温差放大 20% 余量）`)
    lines.push(`  过滤器流量：${r.filterFlow} L/h（每小时循环 6 遍）`)
    lines.push(`  每周换水：${r.weeklyChange} L（约 20%）`)
    lines.push(`  养鱼密度：约 ${r.fishCm} cm 的成鱼总长（按 4 L 水养 1 cm 鱼）`)
    lines.push('')
    lines.push('提示：水体越小温差越快，小于 30 L 建议选可调温加热棒并加温控器；底柜承重要留 30% 余量。')
    return lines.join('\n')
  }, [len, wid, hei, unit, r, roomTemp, targetTemp])

  return (
    <ToolLayout title="水族箱容积与设备" description="按长宽高算水体积与总重，并给出加热棒功率、过滤流量、换水量与养鱼密度。">
      <Panel title="缸体尺寸">
        <div className="grid2">
          <Field label={`长（${unit}）`}><Input value={len} onChange={setLen} type="number" ariaLabel="长" /></Field>
          <Field label={`宽（${unit}）`}><Input value={wid} onChange={setWid} type="number" ariaLabel="宽" /></Field>
          <Field label={`高（${unit}）`}><Input value={hei} onChange={setHei} type="number" ariaLabel="高" /></Field>
          <Field label="玻璃厚度（mm）"><Input value={thick} onChange={setThick} type="number" ariaLabel="玻璃厚度" /></Field>
          <Field label="底砂厚度（cm）"><Input value={substrate} onChange={setSubstrate} type="number" ariaLabel="底砂厚度" /></Field>
          <Field label="单位">
            <Segmented
              value={unit}
              onChange={v => setUnit(v as 'cm' | 'inch')}
              options={[
                { value: 'cm', label: '厘米' },
                { value: 'inch', label: '英寸' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="温度">
        <div className="grid2">
          <Field label="室温（℃）"><Input value={roomTemp} onChange={setRoomTemp} type="number" ariaLabel="室温" /></Field>
          <Field label="目标水温（℃）"><Input value={targetTemp} onChange={setTargetTemp} type="number" ariaLabel="目标水温" /></Field>
        </div>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">水量 {r.waterLiters.toFixed(1)} L</span>
          <span className="chip mono">毛容积 {r.grossLiters.toFixed(1)} L</span>
          <span className="chip mono">总重 ≈ {r.totalWeight.toFixed(0)} kg</span>
          <span className="chip mono">加热棒 {r.heater} W</span>
          <span className="chip mono">过滤 {r.filterFlow} L/h</span>
        </div>
      </Panel>

      <Panel title="明细">
        <table className="data-table">
          <thead><tr><th>项目</th><th>数值</th><th>说明</th></tr></thead>
          <tbody>
            <tr><td>内壁容积</td><td className="mono">{r.innerLiters.toFixed(1)} L</td><td className="faint">已扣玻璃厚度</td></tr>
            <tr><td>底砂体积</td><td className="mono">{r.subLiters.toFixed(1)} L</td><td className="faint">按底面积 × 砂厚</td></tr>
            <tr><td>实际水量</td><td className="mono">{r.waterLiters.toFixed(1)} L</td><td className="faint">不含底砂</td></tr>
            <tr><td>鱼可用空间</td><td className="mono">{r.livestock.toFixed(1)} L</td><td className="faint">再扣 10% 造景</td></tr>
            <tr><td>玻璃重量</td><td className="mono">{r.glassWeight.toFixed(1)} kg</td><td className="faint">密度 2.5 g/cm³</td></tr>
            <tr><td>水的重量</td><td className="mono">{r.waterWeight.toFixed(1)} kg</td><td className="faint">淡水 1 kg/L</td></tr>
            <tr><td>过滤倍率</td><td className="mono">{r.turnover.toFixed(1)} 次/小时</td><td className="faint">建议 5–8 次</td></tr>
            <tr><td>养鱼密度</td><td className="mono">{r.fishCm} cm</td><td className="faint">成鱼总长</td></tr>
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
        <ResultBox value={text} rows={20} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>水量按内壁尺寸扣底砂计算，比「长宽高相乘」更接近实际，加药、下盐请按此值。</li>
          <li>加热棒经验值约 1 W / L，室温与目标温差大或缸体无盖时需加大。</li>
          <li>海水缸把水的密度改成 1.025，盐度 1.023–1.025 比重对应约 33–35‰。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
