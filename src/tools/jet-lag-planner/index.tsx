import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ZONES: Array<{ value: string; label: string }> = [
  { value: 'Asia/Shanghai', label: '北京 UTC+8' },
  { value: 'Asia/Tokyo', label: '东京 UTC+9' },
  { value: 'Asia/Singapore', label: '新加坡 UTC+8' },
  { value: 'Australia/Sydney', label: '悉尼 UTC+11' },
  { value: 'Europe/London', label: '伦敦 UTC+0' },
  { value: 'Europe/Paris', label: '巴黎 UTC+1' },
  { value: 'Europe/Moscow', label: '莫斯科 UTC+3' },
  { value: 'Asia/Dubai', label: '迪拜 UTC+4' },
  { value: 'America/New_York', label: '纽约 UTC-5' },
  { value: 'America/Chicago', label: '芝加哥 UTC-6' },
  { value: 'America/Los_Angeles', label: '洛杉矶 UTC-8' },
  { value: 'America/Sao_Paulo', label: '圣保罗 UTC-3' },
]

const offsetMinutes = (date: Date, zone: string) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date)
  const pick = (type: string) => Number(parts.find(part => part.type === type)?.value ?? '0')
  const asUtc = Date.UTC(pick('year'), pick('month') - 1, pick('day'), pick('hour') % 24, pick('minute'))
  return Math.round((asUtc - date.getTime()) / 60000)
}

const fmtHours = (minutes: number) => {
  const sign = minutes >= 0 ? '+' : '−'
  const abs = Math.abs(minutes)
  const hours = Math.floor(abs / 60)
  const rest = abs % 60
  return `${sign}${hours}${rest ? `:${String(rest).padStart(2, '0')}` : ''} 小时`
}

export default function JetLagPlannerTool() {
  const [from, setFrom] = useState('Asia/Shanghai')
  const [to, setTo] = useState('America/New_York')
  const [direction, setDirection] = useState<'east' | 'west'>('east')
  const [depart, setDepart] = useState('13:00')
  const [nights, setNights] = useState('4')
  const [habit, setHabit] = useState<'morning' | 'neutral' | 'evening'>('neutral')
  const toast = useToast()

  const result = useMemo(() => {
    const now = new Date()
    const diff = offsetMinutes(now, to) - offsetMinutes(now, from)
    const hours = Math.round(diff / 60)
    const absHours = Math.abs(hours)
    const adjustDays = Math.max(1, Math.round(absHours / (direction === 'east' ? 1 : 1.5)))
    const shiftPerDay = absHours / adjustDays
    const nightsNumber = Math.max(1, Number(nights) || 1)
    const [departHour] = depart.split(':').map(Number)
    const arriveHour = (((departHour + nightsNumber + hours) % 24) + 24) % 24
    const plan: string[] = []
    plan.push(`出发地时区与目的地相差 ${fmtHours(diff)}（${hours > 0 ? '向东飞' : hours < 0 ? '向西飞' : '同时区'}）。`)
    plan.push(
      absHours <= 3
        ? '时差 3 小时以内，通常不需要刻意调整，落地后按当地时间正常吃睡即可。'
        : `预计需要 ${adjustDays} 天适应，平均每天把作息移动约 ${shiftPerDay.toFixed(1)} 小时。`,
    )
    plan.push('')
    plan.push('【出发前 3 天】')
    if (hours > 0) {
      plan.push(`每天把入睡与起床时间提前 ${Math.min(2, Math.max(1, Math.round(shiftPerDay / 2)))} 小时；早上多见光，晚上提前调暗。`)
    } else if (hours < 0) {
      plan.push(`每天把入睡与起床时间推后 ${Math.min(2, Math.max(1, Math.round(shiftPerDay / 2)))} 小时；傍晚多见光，早晨避免强光。`)
    } else {
      plan.push('同时区，无需提前调整。')
    }
    plan.push(`按 ${depart} 的航班倒推：登机前 2 小时别再喝咖啡，机上按目的地时间安排一次睡眠。`)
    plan.push('')
    plan.push('【抵达当天】')
    plan.push(`当地 ${String(arriveHour).padStart(2, '0')}:00 前后落地，即使困也撑到当地 21:00 之后再睡，首夜最多睡 8 小时。`)
    plan.push(hours > 0 ? '上午尽量在户外晒 30 分钟太阳，帮助生物钟前移。' : '傍晚在户外待到日落，帮助生物钟后移。')
    plan.push('白天小睡不超过 20 分钟，且不要晚于当地 15:00。')
    plan.push('')
    plan.push('【前 3 晚】')
    plan.push(`第 1–${Math.min(3, adjustDays)} 晚固定 ${habit === 'morning' ? '22:30' : habit === 'evening' ? '00:30' : '23:30'} 熄灯，早上按当地时间起床，别用周末补觉。`)
    plan.push('睡前 4 小时不摄入咖啡因，睡前一小时把屏幕亮度调低。')
    plan.push('')
    plan.push('【咖啡因与光照小抄】')
    plan.push('向东飞（时差提前）时早上多晒太阳；向西飞（时差推后）时傍晚多晒太阳。')
    return { text: plan.join('\n'), hours, absHours, adjustDays }
  }, [from, to, direction, depart, nights, habit])

  return (
    <ToolLayout title="时差倒时差计划" description="按出发地与目的地的实际时差、航班时刻与睡眠习惯，给出出发前、抵达当天与前几晚的作息调整建议。">
      <Panel title="行程">
        <div className="grid2">
          <Field label="出发地">
            <Select value={from} onChange={setFrom} options={ZONES} />
          </Field>
          <Field label="目的地">
            <Select value={to} onChange={setTo} options={ZONES} />
          </Field>
          <Field label="飞行方向" hint="向东飞通常更难适应">
            <Select
              value={direction}
              onChange={value => setDirection(value as 'east' | 'west')}
              options={[
                { value: 'east', label: '向东飞' },
                { value: 'west', label: '向西飞' },
              ]}
            />
          </Field>
          <Field label="起飞时间（当地）">
            <Input value={depart} onChange={setDepart} type="time" ariaLabel="起飞时间" />
          </Field>
          <Field label="飞行时长（小时）">
            <Input value={nights} onChange={setNights} type="number" min={1} max={24} step={1} />
          </Field>
          <Field label="你的作息类型">
            <Select
              value={habit}
              onChange={value => setHabit(value as 'morning' | 'neutral' | 'evening')}
              options={[
                { value: 'morning', label: '早睡早起型' },
                { value: 'neutral', label: '中间型' },
                { value: 'evening', label: '晚睡晚起型' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="计划"
        action={
          <Button
            onClick={() => {
              void copyText(result.text)
              toast('已复制计划', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.text} rows={22} />
      </Panel>

      <Panel title="参考">
        <table className="data-table">
          <thead>
            <tr>
              <th>时差</th>
              <th>大致适应天数</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">≤ 3 小时</td>
              <td>0–1 天</td>
              <td>基本无感，落地按当地时间作息</td>
            </tr>
            <tr>
              <td className="mono">4–6 小时</td>
              <td>2–3 天</td>
              <td>向东飞更明显，首日避免长睡</td>
            </tr>
            <tr>
              <td className="mono">7–9 小时</td>
              <td>4–6 天</td>
              <td>建议出发前就开始提前/推后入睡</td>
            </tr>
            <tr>
              <td className="mono">10 小时以上</td>
              <td>1 周左右</td>
              <td>光照与用餐时间是关键锚点</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
