import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const PRESETS = [
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Australia/Sydney',
]

const formatter = (zone: string) =>
  new Intl.DateTimeFormat('zh-CN', {
    timeZone: zone,
    hour12: false,
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

const hourOf = (zone: string, date: Date): number =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hour12: false }).format(date).replace('24', '00'))

const zonedToUtc = (zone: string, date: string, time: string): Date | null => {
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  if (![year, month, day, hour, minute].every((value) => Number.isFinite(value))) return null
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(utcGuess))
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  const shownAsUtc = Date.UTC(pick('year'), pick('month') - 1, pick('day'), pick('hour') % 24, pick('minute'))
  const offset = shownAsUtc - utcGuess
  return new Date(utcGuess - offset)
}

export default function TimezoneMeetingTool() {
  const [zones, setZones] = useState('Asia/Shanghai\nEurope/London\nAmerica/New_York')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [time, setTime] = useState('15:00')
  const [base, setBase] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const toast = useToast()

  const out = useMemo(() => {
    const zoneList = [...new Set(zones.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))]
    if (zoneList.length === 0) return { error: '至少填一个时区', rows: [], options: [] }
    const stamp = zonedToUtc(base, date, time)
    if (!stamp || Number.isNaN(stamp.getTime())) return { error: '日期或时间格式不对', rows: [], options: [] }
    const invalid = zoneList.filter((zone) => {
      try {
        formatter(zone)
        return false
      } catch {
        return true
      }
    })
    if (invalid.length > 0) return { error: `无法识别的时区：${invalid.join('、')}（需 IANA 名称，如 Asia/Shanghai）`, rows: [], options: [] }
    const rows = zoneList.map((zone) => {
      const hour = hourOf(zone, stamp)
      return {
        zone,
        text: formatter(zone).format(stamp),
        hour,
        work: hour >= 9 && hour < 18,
        early: hour < 7 || hour >= 22,
      }
    })
    const options: { label: string; baseHour: string; detail: string }[] = []
    const baseZone = base
    for (let hour = 0; hour < 24; hour++) {
      const probe = new Date(stamp)
      probe.setHours(probe.getHours() - hourOf(baseZone, stamp) + hour)
      const ok = rows.every((row) => {
        const h = hourOf(row.zone, probe)
        return h >= 9 && h < 18
      })
      if (ok) options.push({ label: `基准时区 ${String(hour).padStart(2, '0')}:00`, baseHour: String(hour).padStart(2, '0'), detail: '所有时区都在 9–18 点' })
    }
    return { error: '', rows, options }
  }, [zones, date, time, base])

  return (
    <ToolLayout title="跨时区会议时段" description="填一个时刻，看各地分别几点；只有全员在 9–18 点的时段才适合开会">
      <Panel title="时刻与时区">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="日期" inline>
            <Input value={date} onChange={setDate} type="date" ariaLabel="日期" />
          </Field>
          <Field label="时间" inline hint="按下面的基准时区理解">
            <Input value={time} onChange={setTime} placeholder="15:00" ariaLabel="时间" />
          </Field>
          <Field label="基准时区" inline hint="浏览器本地时区，可改">
            <Input value={base} onChange={setBase} placeholder="Asia/Shanghai" ariaLabel="基准时区" />
          </Field>
        </div>
        <Field label="参与方时区（一行一个）" hint="IANA 名称，如 Europe/Berlin；点下方按钮可加常用">
          <TextBox value={zones} onChange={setZones} rows={5} placeholder="Asia/Shanghai" />
        </Field>
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map((zone) => (
            <Button
              key={zone}
              variant="ghost"
              onClick={() => setZones((prev) => (prev.split('\n').map((line) => line.trim()).includes(zone) ? prev : `${prev.trim()}\n${zone}`.trim()))}
            >
              + {zone.split('/')[1]}
            </Button>
          ))}
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel
            title="各地当地时间"
            action={
              <Button
                variant="ghost"
                onClick={() =>
                  copyText(out.rows.map((row) => `${row.zone}\t${row.text}`).join('\n')).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))
                }
              >
                复制
              </Button>
            }
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 220 }}>时区</th>
                  <th style={{ width: 240 }}>当地时间</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map((row) => (
                  <tr key={row.zone}>
                    <td className="mono">{row.zone}</td>
                    <td className="mono">{row.text}</td>
                    <td>
                      <span className="chip" style={{ color: row.work ? 'var(--success)' : row.early ? 'var(--danger)' : 'var(--warning)', borderColor: 'currentColor' }}>
                        {row.work ? '工作时间' : row.early ? '深夜' : '早晚时段'}
                      </span>
                      <span className="faint" style={{ marginLeft: 8, fontSize: 12.5 }}>{row.hour} 点</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel
            title="全员 9–18 点的可选时段"
          >
            {out.options.length === 0 ? (
              <p className="faint" style={{ margin: 0 }}>
                这一天没有任何一个整点能让所有时区都落在 9–18 点。差 8 小时以上时区（如上海 ↔ 纽约）通常只能迁就一方，
                建议改成书面异步沟通或分两场。
              </p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 220 }}>基准时区时刻</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {out.options.map((option) => (
                    <tr key={option.baseHour}>
                      <td className="mono">{option.baseHour}:00</td>
                      <td className="faint">{option.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              夏令时由浏览器内置时区库自动处理，输入日期不同结果会变。判断口径为 9:00–17:59（不含 18:00），
              并假设周末照常开会——真实排会请再避开对方休息日。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
