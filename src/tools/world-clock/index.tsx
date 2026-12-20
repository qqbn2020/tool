import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

const CITIES: Array<{ city: string; zone: string }> = [
  { city: '北京', zone: 'Asia/Shanghai' },
  { city: '东京', zone: 'Asia/Tokyo' },
  { city: '首尔', zone: 'Asia/Seoul' },
  { city: '新加坡', zone: 'Asia/Singapore' },
  { city: '悉尼', zone: 'Australia/Sydney' },
  { city: '迪拜', zone: 'Asia/Dubai' },
  { city: '莫斯科', zone: 'Europe/Moscow' },
  { city: '柏林', zone: 'Europe/Berlin' },
  { city: '巴黎', zone: 'Europe/Paris' },
  { city: '伦敦', zone: 'Europe/London' },
  { city: '纽约', zone: 'America/New_York' },
  { city: '芝加哥', zone: 'America/Chicago' },
  { city: '洛杉矶', zone: 'America/Los_Angeles' },
  { city: '圣保罗', zone: 'America/Sao_Paulo' },
]

const formatTime = (date: Date, zone: string) =>
  new Intl.DateTimeFormat('zh-CN', {
    timeZone: zone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)

const formatDate = (date: Date, zone: string) =>
  new Intl.DateTimeFormat('zh-CN', {
    timeZone: zone,
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).format(date)

const offsetMinutes = (date: Date, zone: string) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date)
  const pick = (type: string) => Number(parts.find(part => part.type === type)?.value ?? '0')
  const hour = pick('hour') % 24
  const asUtc = Date.UTC(pick('year'), pick('month') - 1, pick('day'), hour, pick('minute'), pick('second'))
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000)
}

const shift = (minutes: number) => {
  if (minutes === 0) return '同时区'
  const sign = minutes > 0 ? '+' : '−'
  const abs = Math.abs(minutes)
  const hours = Math.floor(abs / 60)
  const rest = abs % 60
  return `北京${sign}${hours}${rest ? `:${String(rest).padStart(2, '0')}` : ''} 小时`
}

export default function WorldClockTool() {
  const [now, setNow] = useState(() => new Date())
  const [paused, setPaused] = useState(false)
  const [selected, setSelected] = useState<string[]>(CITIES.map(item => item.zone))

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [paused])

  const rows = useMemo(() => {
    const base = offsetMinutes(now, 'Asia/Shanghai')
    return CITIES.filter(item => selected.includes(item.zone)).map(item => {
      const diff = offsetMinutes(now, item.zone) - base
      return {
        ...item,
        time: formatTime(now, item.zone),
        date: formatDate(now, item.zone),
        diff: shift(diff),
        day: diff === 0 ? '' : diff > 0 ? '次日' : '前日',
        night: (() => {
          const hour = Number(formatTime(now, item.zone).slice(0, 2))
          return hour < 6 || hour >= 20
        })(),
      }
    })
  }, [now, selected])

  const toggle = (zone: string) => {
    setSelected(prev => (prev.includes(zone) ? prev.filter(item => item !== zone) : [...prev, zone]))
  }

  return (
    <ToolLayout description="多城市当前时间对照：显示各时区的时间、日期与相对北京的时差，每秒自动刷新，时区数据来自浏览器内置的 IANA 库。">
      <Panel
        title="城市"
        action={
          <Button variant="ghost" onClick={() => setPaused(value => !value)}>
            {paused ? '继续走时' : '暂停'}
          </Button>
        }
      >
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {CITIES.map(item => (
            <label
              key={item.zone}
              className={selected.includes(item.zone) ? 'chip chip-ok' : 'chip'}
              style={{ cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={selected.includes(item.zone)}
                onChange={() => toggle(item.zone)}
                style={{ marginRight: 6 }}
              />
              {item.city}
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="时钟">
        <table className="data-table">
          <thead>
            <tr>
              <th>城市</th>
              <th>时间</th>
              <th>日期</th>
              <th>相对北京</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.zone}>
                <td>
                  {row.city} {row.night ? '🌙' : '☀️'}
                  <div className="faint mono">{row.zone}</div>
                </td>
                <td className="mono" style={{ fontSize: '1.05rem' }}>{row.time}</td>
                <td>
                  {row.date} {row.day}
                </td>
                <td className="faint">{row.diff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
