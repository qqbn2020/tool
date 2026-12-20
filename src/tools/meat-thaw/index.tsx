import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Field, Segmented, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Method = 'fridge' | 'coldWater' | 'room'

const RATES: Record<Method, { label: string; perCm: number; perKg: number; note: string }> = {
  // 冷藏室：约每 500g / 2.5cm 厚度需 5 小时，按 0.6 小时/100g 估算
  fridge: { label: '冷藏室 4°C', perCm: 4, perKg: 6, note: '最安全，需提前一天放进去' },
  // 冷水解冻：每 500g 约 30 分钟，且每 30 分钟换水
  coldWater: { label: '冷水浸泡', perCm: 2, perKg: 1, note: '必须密封，每 30 分钟换一次水' },
  room: { label: '室温放置', perCm: 2.5, perKg: 1.2, note: '不推荐：表面易进入危险温区' },
}

export default function MeatThawTool() {
  const [weight, setWeight] = useState('1000')
  const [thickness, setThickness] = useState('5')
  const [method, setMethod] = useState<Method>('fridge')
  const [roomTemp, setRoomTemp] = useState('25')
  const toast = useToast()

  const result = useMemo(() => {
    const kg = Math.max(0.1, (Number(weight) || 0) / 1000)
    const cm = Math.max(0.5, Number(thickness) || 5)
    const rate = RATES[method]
    let hours = kg * rate.perKg + cm * rate.perCm
    // 冷藏按 4°C 基准，室温按 20°C 基准做温度修正
    if (method === 'room') {
      const factor = Math.pow(2, (Number(roomTemp) - 20) / 10)
      hours = hours / Math.max(0.4, factor)
    }
    const minutes = Math.round(hours * 60)
    const safe = method === 'fridge' || method === 'coldWater'
    return { kg, cm, hours, minutes, rate, safe }
  }, [weight, thickness, method, roomTemp])

  const steps = useMemo(() => {
    const lines: string[] = []
    lines.push(`重量 ${weight} g，厚度 ${thickness} cm，方式：${result.rate.label}`)
    lines.push(`预计需要 ${result.hours < 1 ? `${result.minutes} 分钟` : `${result.hours.toFixed(1)} 小时`}`)
    lines.push('')
    lines.push('操作要点：')
    lines.push(`- ${result.rate.note}`)
    if (method === 'coldWater') {
      lines.push(`- 换水次数约 ${Math.max(1, Math.ceil(result.minutes / 30))} 次，水温保持 20°C 以下`)
      lines.push('- 密封袋排空空气，避免肉直接接触水')
    }
    if (method === 'fridge') {
      lines.push('- 放在冷藏室最下层，用盘子接血水，避免污染其他食物')
      lines.push('- 解冻后 1–2 天内吃完，不要再次冷冻')
    }
    if (method === 'room') {
      lines.push('- 室温解冻表面很快超过 4°C，细菌繁殖快，建议改用冷藏或冷水')
    }
    if (method === 'fridge') {
      // 提前量提示
      const start = new Date(Date.now() + result.hours * 3600 * 1000)
      lines.push('')
      lines.push(`若现在开始，约 ${start.getHours().toString().padStart(2, '0')}:${start.getMinutes().toString().padStart(2, '0')} 可用（跨天请自行加日期）`)
    }
    lines.push('')
    lines.push('安全线：整块肉中心温度需回到 4°C 以下保存，或直接进入烹饪不再回温存放。')
    return lines.join('\n')
  }, [result, weight, thickness, method])

  return (
    <ToolLayout
      title="肉类解冻时间"
      description="按重量与厚度估算冷藏、冷水、室温三种方式的解冻时长。冷藏最安全但要提前一天，冷水快但必须密封换水，室温不建议。"
    >
      <Panel title="食材">
        <div className="grid2">
          <Field label="重量（g）">
            <Input value={weight} onChange={setWeight} type="number" min={50} ariaLabel="重量" />
          </Field>
          <Field label="最厚处（cm）">
            <Input value={thickness} onChange={setThickness} type="number" min={0.5} step={0.5} ariaLabel="厚度" />
          </Field>
        </div>
        <Field label="解冻方式">
          <Segmented
            value={method}
            onChange={value => setMethod(value as Method)}
            options={[
              { value: 'fridge', label: '冷藏室' },
              { value: 'coldWater', label: '冷水' },
              { value: 'room', label: '室温' },
            ]}
          />
        </Field>
        {method === 'room' && (
          <Field label="室温（°C）">
            <Input value={roomTemp} onChange={setRoomTemp} type="number" min={5} max={40} ariaLabel="室温" />
          </Field>
        )}
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">
            {result.hours < 1 ? `${result.minutes} 分钟` : `${result.hours.toFixed(1)} 小时`}
          </span>
          <span className="chip mono">{result.kg.toFixed(2)} kg</span>
          <span className={result.safe ? 'chip chip-ok' : 'chip'} style={result.safe ? undefined : { color: 'var(--warning)' }}>
            {result.safe ? '安全方式' : '有风险'}
          </span>
        </div>
        <table className="data-table" style={{ marginTop: 12 }}>
          <thead>
            <tr>
              <th>方式</th>
              <th>参考速度</th>
              <th>安全</th>
            </tr>
          </thead>
          <tbody>
            {(['fridge', 'coldWater', 'room'] as Method[]).map(key => (
              <tr key={key} style={{ background: key === method ? 'var(--surface-3)' : undefined }}>
                <td>{RATES[key].label}</td>
                <td className="faint">{RATES[key].note}</td>
                <td style={{ color: key === 'room' ? 'var(--danger)' : 'var(--success)' }}>{key === 'room' ? '不建议' : '安全'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="时间与要点"
        action={
          <Button
            onClick={() => {
              void copyText(steps)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={steps} rows={14} />
      </Panel>

      <Panel title="食品安全">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>4–60°C 是细菌快速繁殖的危险温区，室温解冻时表面长时间停留在这里。</li>
          <li>解冻过的肉不要再次冷冻：细胞破裂出水，口感变差且反复升温更危险。</li>
          <li>微波解冻要立刻烹饪，因为部分区域可能已经开始变熟。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
