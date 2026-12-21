import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { cached, fetchJson } from '../../shared/lib/fetch-json'

interface Geo {
  id: number; name: string; latitude: number; longitude: number
  country: string; admin1?: string; timezone?: string
}

interface Forecast {
  current: { time: string; temperature_2m: number; relative_humidity_2m: number; weather_code: number; wind_speed_10m: number }
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[] }
  current_units: Record<string, string>
}

const WEATHER: Record<number, string> = {
  0: '晴', 1: '大致晴朗', 2: '局部多云', 3: '阴',
  45: '雾', 48: '雾凇', 51: '小毛毛雨', 53: '毛毛雨', 55: '强毛毛雨',
  61: '小雨', 63: '中雨', 65: '大雨', 71: '小雪', 73: '中雪', 75: '大雪',
  77: '雪粒', 80: '阵雨', 81: '中阵雨', 82: '强阵雨', 85: '阵雪', 86: '强阵雪',
  95: '雷阵雨', 96: '雷阵雨伴冰雹', 99: '强雷阵雨伴冰雹',
}

export default function WeatherTool() {
  const [city, setCity] = useState('北京')
  const [geos, setGeos] = useState<Geo[]>([])
  const [forecast, setForecast] = useState<Forecast | null>(null)
  const [place, setPlace] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const search = async () => {
    if (!city.trim()) {
      setError('请输入城市名')
      return
    }
    setBusy(true)
    setError('')
    setForecast(null)
    try {
      const data = await cached(
        `geo:${city.trim()}`,
        24 * 60 * 60 * 1000,
        () => fetchJson<{ results?: Geo[] }>(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=8&language=zh&format=json`,
        ),
      )
      const list = data.results ?? []
      if (list.length === 0) {
        setError('未找到该城市，请换个名称试试')
        return
      }
      setGeos(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : '搜索失败')
    } finally {
      setBusy(false)
    }
  }

  const loadForecast = async (geo: Geo) => {
    setBusy(true)
    setError('')
    try {
      const data = await cached(
        `weather:${geo.latitude.toFixed(3)}:${geo.longitude.toFixed(3)}`,
        10 * 60 * 1000,
        () => fetchJson<Forecast>(
          `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}` +
          `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`,
        ),
      )
      setForecast(data)
      setPlace([geo.country, geo.admin1, geo.name].filter(Boolean).join(' · '))
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取天气失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="天气查询" description="按城市名查询当前天气与未来数日预报。数据来自 Open-Meteo 公共接口（CC BY 4.0），需联网；城市名会发送给 Open-Meteo 的地理编码服务">
      <Panel title="搜索城市">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <Input value={city} onChange={setCity} placeholder="城市名，如 北京 / Shanghai" ariaLabel="城市名" />
          </div>
          <Button onClick={() => void search()} disabled={busy}>{busy ? '搜索中…' : '搜索'}</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        {geos.length > 0 && (
          <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {geos.map((geo) => (
              <Button key={geo.id} variant="ghost" onClick={() => void loadForecast(geo)}>
                {geo.name}{geo.admin1 ? ` · ${geo.admin1}` : ''}{geo.country ? ` · ${geo.country}` : ''}
              </Button>
            ))}
          </div>
        )}
      </Panel>

      {forecast && (
        <>
          <Panel title={`当前天气 · ${place}`}>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div>
                <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.2 }}>
                  {forecast.current.temperature_2m}<span style={{ fontSize: 18 }}>°C</span>
                </div>
                <div className="faint">{WEATHER[forecast.current.weather_code] ?? `代码 ${forecast.current.weather_code}`}</div>
              </div>
              <div className="faint" style={{ lineHeight: 1.8 }}>
                <div>湿度：{forecast.current.relative_humidity_2m}%</div>
                <div>风速：{forecast.current.wind_speed_10m} {forecast.current_units.wind_speed_10m}</div>
                <div>观测时间：{forecast.current.time}</div>
              </div>
            </div>
          </Panel>

          <Panel title="未来预报">
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead><tr><th>日期</th><th>天气</th><th>最高</th><th>最低</th></tr></thead>
                <tbody>
                  {forecast.daily.time.map((day, i) => (
                    <tr key={day}>
                      <td className="mono">{day}</td>
                      <td>{WEATHER[forecast.daily.weather_code[i]] ?? forecast.daily.weather_code[i]}</td>
                      <td className="mono">{forecast.daily.temperature_2m_max[i]}°C</td>
                      <td className="mono">{forecast.daily.temperature_2m_min[i]}°C</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      <Panel title="关于数据">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          天气数据来自{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
          {' '}（CC BY 4.0），地理编码同样由其提供。查询时城市名会发送给 Open-Meteo；结果在浏览器内缓存 10 分钟。非商业用途每日约 1 万次额度。
        </p>
      </Panel>
    </ToolLayout>
  )
}
