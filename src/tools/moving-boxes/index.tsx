import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const BOX_TYPES = [
  { id: 'S', name: '小箱 S（40×30×30 cm，约 40 L）', volume: 36, load: '书籍、CD、小家电' },
  { id: 'M', name: '中箱 M（50×40×40 cm，约 80 L）', volume: 80, load: '衣物、锅具、杂物' },
  { id: 'L', name: '大箱 L（60×50×40 cm，约 120 L）', volume: 120, load: '被褥、枕头、玩偶' },
  { id: 'B', name: '书箱（40×30×25 cm，约 30 L）', volume: 30, load: '书籍、文件、瓶罐' },
]

interface Room {
  name: string
  boxes: string
}

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) && v >= 0 ? v : 0
}

export default function MovingBoxesTool() {
  const [rooms, setRooms] = useState<Room[]>([
    { name: '卧室', boxes: '8' },
    { name: '客厅', boxes: '6' },
    { name: '厨房', boxes: '5' },
    { name: '书房', boxes: '6' },
  ])
  const [people, setPeople] = useState('2')
  const [mode, setMode] = useState<'box' | 'room'>('box')
  const toast = useToast()

  const total = useMemo(() => rooms.reduce((a, r) => a + num(r.boxes), 0), [rooms])

  const plan = useMemo(() => {
    const n = Math.max(0, Math.round(total))
    // 分配比例：大件多、书少
    const ratio = { S: 0.25, M: 0.35, L: 0.2, B: 0.2 }
    const counts = {
      S: Math.round(n * ratio.S),
      M: Math.round(n * ratio.M),
      L: Math.round(n * ratio.L),
      B: Math.round(n * ratio.B),
    }
    const diff = n - (counts.S + counts.M + counts.L + counts.B)
    counts.M += diff
    const volume = counts.S * 36 + counts.M * 80 + counts.L * 120 + counts.B * 30
    const bubbleRoll = Math.ceil(n * 0.12) // 每 8 箱约 1 卷
    const tapeRoll = Math.ceil(n / 12) + 1
    const labels = n * 2
    const wraps = Math.ceil(n * 0.4)
    const trips = Math.max(1, Math.ceil(volume / 4000)) // 约 4 m³ 一小货车
    const trunkVolume = Math.max(2, Math.ceil(volume / 1000) * 1.3)
    const personHours = (n * 8) / Math.max(1, num(people)) / 60 // 每箱约 8 分钟
    const days = Math.max(1, Math.ceil(personHours / 4))
    return { counts, volume, bubbleRoll, tapeRoll, labels, wraps, trips, trunkVolume, personHours, days }
  }, [total, people])

  const roomPlan = useMemo(() => {
    if (mode === 'room') return []
    return rooms.map(r => {
      const n = num(r.boxes)
      return {
        name: r.name || '房间',
        boxes: n,
        volume: Math.round(n * 60),
        weight: Math.round(n * 12),
      }
    })
  }, [rooms, mode])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`共 ${Math.round(total)} 个纸箱，预计总体积 ${plan.volume} L（${(plan.volume / 1000).toFixed(2)} m³）`)
    lines.push('')
    lines.push('纸箱分配：')
    for (const t of BOX_TYPES) {
      const key = t.id as keyof typeof plan.counts
      lines.push(`  ${t.name} × ${plan.counts[key]} 个（${t.load}）`)
    }
    lines.push('')
    lines.push('辅材：')
    lines.push(`  气泡膜 / 珍珠棉：${plan.bubbleRoll} 卷（每 8 箱约 1 卷）`)
    lines.push(`  封箱胶带：${plan.tapeRoll} 卷`)
    lines.push(`  标签贴纸：${plan.labels} 张（每箱 2 张）`)
    lines.push(`  缠绕膜 / 大件包裹：${plan.wraps} 件`)
    lines.push('')
    lines.push('车辆与人力：')
    lines.push(`  约需 ${plan.trunkVolume} m³ 车厢，小货车（4 m³）约 ${plan.trips} 车次`)
    lines.push(`  ${num(people) || 1} 人打包预计 ${plan.personHours.toFixed(1)} 小时，按每天 4 小时计约 ${plan.days} 天`)
    lines.push('')
    lines.push('按房间估算：')
    for (const r of roomPlan) lines.push(`  ${r.name}\t${r.boxes} 箱\t约 ${r.volume} L\t约 ${r.weight} kg`)
    lines.push('')
    lines.push('提示：书籍、瓶罐单独装箱控制单箱不超过 15 kg；被褥用大箱真空压缩可省 40% 体积。')
    return lines.join('\n')
  }, [total, plan, people, roomPlan])

  return (
    <ToolLayout title="搬家纸箱估算" description="按房间数量估算纸箱规格分配、辅材用量、车厢体积与打包工时。">
      <Panel title="房间与箱数">
        <div className="stack">
          {rooms.map((r, i) => (
            <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <Input
                value={r.name}
                onChange={v => setRooms(prev => prev.map((x, idx) => (idx === i ? { ...x, name: v } : x)))}
                placeholder="房间名"
                ariaLabel={`房间 ${i + 1}`}
              />
              <Input
                value={r.boxes}
                onChange={v => setRooms(prev => prev.map((x, idx) => (idx === i ? { ...x, boxes: v } : x)))}
                type="number"
                min={0}
                placeholder="箱数"
                ariaLabel={`箱数 ${i + 1}`}
                style={{ width: 110 }}
              />
              <Button variant="ghost" onClick={() => setRooms(prev => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))}>
                删除
              </Button>
            </div>
          ))}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => setRooms(prev => [...prev, { name: '', boxes: '3' }])}>添加房间</Button>
        </div>
      </Panel>

      <Panel title="条件">
        <div className="grid2">
          <Field label="打包人数">
            <Input value={people} onChange={setPeople} type="number" min={1} step={1} ariaLabel="打包人数" />
          </Field>
          <Field label="明细展示">
            <Segmented
              value={mode}
              onChange={v => setMode(v as 'box' | 'room')}
              options={[
                { value: 'box', label: '含房间明细' },
                { value: 'room', label: '仅总计' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{Math.round(total)} 个纸箱</span>
          <span className="chip mono">{(plan.volume / 1000).toFixed(2)} m³</span>
          <span className="chip mono">约 {plan.trunkVolume} m³ 车厢</span>
          <span className="chip mono">胶带 {plan.tapeRoll} 卷</span>
          <span className="chip mono">约 {plan.personHours.toFixed(1)} 人时</span>
        </div>
      </Panel>

      <Panel title="纸箱分配">
        <table className="data-table">
          <thead><tr><th>规格</th><th>数量</th><th>适用物品</th></tr></thead>
          <tbody>
            {BOX_TYPES.map(t => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td className="mono">{plan.counts[t.id as keyof typeof plan.counts]}</td>
                <td className="faint">{t.load}</td>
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
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>默认每箱约 60 L 有效装载、12 kg 重量，书籍箱会明显更重，务必分小箱。</li>
          <li>胶带按每箱 1 米估算，一卷 45 米约封 12 箱，另留 1 卷备用。</li>
          <li>工时按每箱 8 分钟、每天有效 4 小时折算，实际受电梯、楼层、拆装家具影响很大。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
