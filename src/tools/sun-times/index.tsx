import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (value: number) => (value * 180) / Math.PI

const CITIES: Array<[string, number, number, number]> = [
  ['北京', 39.9042, 116.4074, 8],
  ['上海', 31.2304, 121.4737, 8],
  ['广州', 23.1291, 113.2644, 8],
  ['乌鲁木齐', 43.8256, 87.6168, 8],
  ['哈尔滨', 45.8038, 126.5349, 8],
  ['拉萨', 29.652, 91.1721, 8],
  ['三亚', 18.2528, 109.512, 8],
]

const pad = (value: number) => String(Math.floor(value)).padStart(2, '0')

function formatMinutes(minutes: number) {
  const total = ((minutes % 1440) + 1440) % 1440
  return `${pad(total / 60)}:${pad(total % 60)}`
}

function dayOfYear(date: Date) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1)
  return Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86400000) + 1
}

export default function SunTimesTool() {
  const [date, setDate] = useState('2026-12-20')
  const [lat, setLat] = useState('30.5928')
  const [lon, setLon] = useState('114.3055')
  const [offset, setOffset] = useState('8')

  const result = useMemo(() => {
    const parsed = new Date(`${date}T00:00:00Z`)
    if (Number.isNaN(parsed.getTime())) return { error: '日期格式应为 YYYY-MM-DD' }
    const latitude = Number(lat)
    const longitude = Number(lon)
    const tz = Number(offset)
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 89.9) return { error: '纬度需在 -89.9 到 89.9 之间' }
    if (!Number.isFinite(longitude) || Math.abs(longitude) > 180) return { error: '经度需在 -180 到 180 之间' }
    if (!Number.isFinite(tz)) return { error: '时区偏移需为数字' }

    const n = dayOfYear(parsed)
    const gamma = ((2 * Math.PI) / 365) * (n - 1 + 0.5)
    const eqtime =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(gamma) -
        0.032077 * Math.sin(gamma) -
        0.014615 * Math.cos(2 * gamma) -
        0.040849 * Math.sin(2 * gamma))
    const decl =
      0.006918 -
      0.399912 * Math.cos(gamma) +
      0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) +
      0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) +
      0.00148 * Math.sin(3 * gamma)

    const latRad = rad(latitude)
    const cosHa =
      Math.cos(rad(90.833)) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl)

    const noonUTC = 720 - 4 * longitude - eqtime
    const noonLocal = noonUTC + tz * 60

    if (cosHa > 1 || cosHa < -1) {
      const polar = cosHa > 1 ? '极夜' : '极昼'
      return {
        polar,
        decl: deg(decl),
        eqtime,
        noon: formatMinutes(noonLocal),
        sunrise: '—',
        sunset: '—',
        dayLength: cosHa > 1 ? 0 : 24,
        haDeg: 0,
        n,
      }
    }

    const haDeg = deg(Math.acos(cosHa))
    const sunriseUTC = 720 - 4 * (longitude + haDeg) - eqtime
    const sunsetUTC = 720 - 4 * (longitude - haDeg) - eqtime
    const sunrise = sunriseUTC + tz * 60
    const sunset = sunsetUTC + tz * 60
    return {
      polar: '',
      decl: deg(decl),
      eqtime,
      noon: formatMinutes(noonLocal),
      sunrise: formatMinutes(sunrise),
      sunset: formatMinutes(sunset),
      dayLength: (sunset - sunrise) / 60,
      haDeg,
      n,
    }
  }, [date, lat, lon, offset])

  const report = useMemo(() => {
    if ('error' in result) return result.error
    if (result.polar) {
      return [
        `${date} · 纬度 ${lat}° · 经度 ${lon}°`,
        `太阳赤纬 ${result.decl.toFixed(3)}°，时差 ${result.eqtime.toFixed(1)} 分钟`,
        `当前处于${result.polar}，全天${result.polar === '极昼' ? '太阳不落' : '太阳不升'}。`,
        `太阳正午约 ${result.noon}（当地钟表时间）`,
      ].join('\n')
    }
    return [
      `${date} · 纬度 ${lat}° · 经度 ${lon}° · UTC${Number(offset) >= 0 ? '+' : ''}${offset}`,
      `一年中的第 ${result.n} 天`,
      `太阳赤纬 ${result.decl.toFixed(4)}°，时差 ${result.eqtime.toFixed(2)} 分钟`,
      `日出 ${result.sunrise}，日落 ${result.sunset}，太阳正午 ${result.noon}`,
      `昼长 ${Math.floor(result.dayLength)} 小时 ${Math.round((result.dayLength % 1) * 60)} 分（${result.dayLength.toFixed(2)} 小时）`,
      `时角 ${result.haDeg.toFixed(3)}°（地球自转 ${(result.haDeg / 15).toFixed(3)} 小时到正午）`,
    ].join('\n')
  }, [result, date, lat, lon, offset])

  return (
    <ToolLayout
      title="日出日落计算"
      description="给经纬度和日期，算日出、日落、太阳正午与昼长，用的是 NOAA 简化算法"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="日期">
            <Input value={date} onChange={setDate} type="date" />
          </Field>
          <Field label="时区偏移（小时）" hint="东八区填 8，可填小数">
            <Input value={offset} onChange={setOffset} type="number" step={0.5} min={-12} max={14} />
          </Field>
          <Field label="纬度（北正南负）">
            <Input value={lat} onChange={setLat} type="number" step={0.0001} min={-89.9} max={89.9} />
          </Field>
          <Field label="经度（东正西负）">
            <Input value={lon} onChange={setLon} type="number" step={0.0001} min={-180} max={180} />
          </Field>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {CITIES.map(([name, cityLat, cityLon, cityOffset]) => (
            <button
              key={name}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => {
                setLat(String(cityLat))
                setLon(String(cityLon))
                setOffset(String(cityOffset))
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </Panel>

      {"error" in result ? (
        <Panel title="无法计算">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            {result.polar ? (
              <div className="mono" style={{ fontSize: 20 }}>{result.polar}</div>
            ) : (
              <table className="data-table">
                <tbody>
                  <tr>
                    <th>日出</th>
                    <td className="mono" style={{ fontSize: 18 }}>{result.sunrise}</td>
                    <th>日落</th>
                    <td className="mono" style={{ fontSize: 18 }}>{result.sunset}</td>
                  </tr>
                  <tr>
                    <th>太阳正午</th>
                    <td className="mono">{result.noon}</td>
                    <th>昼长</th>
                    <td className="mono">
                      {Math.floor(result.dayLength)}h {Math.round((result.dayLength % 1) * 60)}m
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report ?? ""} rows={8} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>日出日落按太阳中心位于地平线下 50 角分（90.833°）计算，已含大气折射与日面半径。</li>
          <li>结果以「当地钟表时间」输出，时区偏移需自己填，夏令时期间要额外加 1 小时。</li>
          <li>同一经度下，纬度越高夏季昼越长；超过极圈会出现极昼或极夜。</li>
          <li>算法误差通常在 1–2 分钟，山地遮挡、海拔较高会造成更明显的实际偏差。</li>
          <li>「太阳正午」是太阳位于正南（北半球）的时刻，与钟表 12:00 的差就是经度与时差造成的偏差。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
