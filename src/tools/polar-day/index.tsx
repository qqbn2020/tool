import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

const declination = (dayOfYear: number) => -23.44 * Math.cos(rad((360 / 365) * (dayOfYear + 10)))

const dayOfYear = (date: Date) => {
  const start = new Date(date.getFullYear(), 0, 1)
  return Math.floor((date.getTime() - start.getTime()) / 86400000) + 1
}

const solarAltitude = (lat: number, dec: number, hourAngle: number) =>
  deg(Math.asin(Math.sin(rad(lat)) * Math.sin(rad(dec)) + Math.cos(rad(lat)) * Math.cos(rad(dec)) * Math.cos(rad(hourAngle))))

const halfDay = (lat: number, dec: number) => {
  const cosH = -Math.tan(rad(lat)) * Math.tan(rad(dec))
  if (cosH >= 1) return 0
  if (cosH <= -1) return 12
  return deg(Math.acos(cosH)) / 15
}

const classify = (lat: number, dec: number) => {
  const noon = solarAltitude(lat, dec, 0)
  const midnight = solarAltitude(lat, dec, 180)
  if (midnight > 0) return { label: '极昼', noon, midnight, kind: 'day' as const }
  if (midnight > -6) return { label: '民用极昼（曙暮光整夜）', noon, midnight, kind: 'civilDay' as const }
  if (noon < -6) return { label: '民用极夜', noon, midnight, kind: 'civilNight' as const }
  if (noon < 0) return { label: '极夜', noon, midnight, kind: 'night' as const }
  return { label: '正常昼夜交替', noon, midnight, kind: 'normal' as const }
}

const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function PolarDayTool() {
  const today = new Date()
  const [lat, setLat] = useState('69.6496')
  const [date, setDate] = useState(fmtDate(today))
  const [hemi, setHemi] = useState<'north' | 'south'>('north')
  const toast = useToast()

  const result = useMemo(() => {
    const value = Number(lat)
    if (!Number.isFinite(value) || value < 0 || value > 90) return { ok: false as const, error: '纬度请填 0–90 的绝对值，南北半球用下面的按钮切换' }
    const signed = hemi === 'north' ? value : -value
    const parsed = new Date(date + 'T12:00:00')
    if (Number.isNaN(parsed.getTime())) return { ok: false as const, error: '日期格式应为 YYYY-MM-DD' }
    const doy = dayOfYear(parsed)
    const dec = declination(doy)
    const info = classify(signed, dec)
    const dayLength = halfDay(signed, dec) * 2
    const year = parsed.getFullYear()
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    const total = isLeap ? 366 : 365
    const same = (d: number) => classify(signed, declination(d)).kind === info.kind
    let start = doy
    let end = doy
    for (let i = 0; i < total; i++) {
      const d = ((doy - i - 1 + total) % total) + 1
      if (!same(d)) break
      start = d
    }
    for (let i = 0; i < total; i++) {
      const d = ((doy + i) % total) + 1
      if (!same(d)) break
      end = d
    }
    const length = ((end - start + total) % total) + 1
    const dateOf = (d: number) => {
      const base = new Date(year, 0, d)
      return fmtDate(base)
    }
    return { ok: true as const, signed, dec, info, dayLength, start, end, length, dateOf, total }
  }, [lat, date, hemi])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`位置：${Math.abs(result.signed).toFixed(2)}°${result.signed >= 0 ? 'N' : 'S'}，日期 ${date}`)
    lines.push(`太阳赤纬：${result.dec.toFixed(2)}°`)
    lines.push(`判断结论：${result.info.label}`)
    lines.push(`正午太阳高度：${result.info.noon.toFixed(2)}°`)
    lines.push(`午夜太阳高度：${result.info.midnight.toFixed(2)}°`)
    lines.push(`当日白昼长度：${result.dayLength.toFixed(2)} 小时`)
    lines.push('')
    lines.push(`本轮「${result.info.label}」持续：${result.length} 天`)
    lines.push(`起止：${result.dateOf(result.start)} → ${result.dateOf(result.end)}`)
    return lines.join('\n')
  }, [result, date])

  return (
    <ToolLayout
      title="极昼极夜查询"
      description="按纬度与日期算太阳赤纬、正午与午夜太阳高度，判断极昼、极夜（含民用曙暮光口径）与持续天数。"
    >
      <Panel title="位置与日期">
        <div className="grid2">
          <Field label="纬度（绝对值）" hint="北极圈 66.56°">
            <Input value={lat} onChange={setLat} type="number" min={0} max={90} step={0.01} ariaLabel="纬度" />
          </Field>
          <Field label="半球">
            <Segmented
              value={hemi}
              onChange={value => setHemi(value as 'north' | 'south')}
              options={[
                { value: 'north', label: '北半球' },
                { value: 'south', label: '南半球' },
              ]}
            />
          </Field>
          <Field label="日期">
            <Input value={date} onChange={setDate} type="date" ariaLabel="日期" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结论">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className={`chip ${result.info.kind === 'normal' ? '' : 'chip-ok'}`}>{result.info.label}</span>
            <span className="chip mono">赤纬 {result.dec.toFixed(1)}°</span>
            <span className="chip mono">白昼 {result.dayLength.toFixed(1)} h</span>
            <span className="chip mono">持续 {result.length} 天</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>正午太阳高度</td><td className="mono">{result.info.noon.toFixed(2)}°</td></tr>
              <tr><td>午夜太阳高度</td><td className="mono">{result.info.midnight.toFixed(2)}°</td></tr>
              <tr><td>现象区间</td><td className="mono">{result.dateOf(result.start)} → {result.dateOf(result.end)}</td></tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本报告"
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>太阳赤纬用简化年周期公式（误差约 0.5°），判断极昼极夜足够用。</li>
          <li>极昼：午夜太阳仍在地平线以上；民用极昼：午夜太阳高度高于 −6°，天不黑但可能见不到日面。</li>
          <li>持续天数按全年逐日扫描统计，闰年 366 天会自动处理。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
