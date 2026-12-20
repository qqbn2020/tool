import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const R = 6371.0088
const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

interface Point { lat: number; lon: number }

const distance = (a: Point, b: Point) => {
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

const bearing = (a: Point, b: Point) => {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat))
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon))
  return (deg(Math.atan2(y, x)) + 360) % 360
}

const compass = (b: number) => {
  const names = ['正北', '东北偏北', '东北', '东北偏东', '正东', '东南偏东', '东南', '东南偏南', '正南', '西南偏南', '西南', '西南偏西', '正西', '西北偏西', '西北', '西北偏北']
  return names[Math.round(b / 22.5) % 16]
}

const parsePoint = (lat: string, lon: string): Point | null => {
  const a = Number(lat)
  const b = Number(lon)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  if (Math.abs(a) > 90 || Math.abs(b) > 180) return null
  return { lat: a, lon: b }
}

export default function HaversineTool() {
  const [lat1, setLat1] = useState('39.9042')
  const [lon1, setLon1] = useState('116.4074')
  const [lat2, setLat2] = useState('31.2304')
  const [lon2, setLon2] = useState('121.4737')
  const [speed, setSpeed] = useState('900')
  const toast = useToast()

  const result = useMemo(() => {
    const a = parsePoint(lat1, lon1)
    const b = parsePoint(lat2, lon2)
    if (!a || !b) return { ok: false as const, error: '请填写有效坐标：纬度 ±90，经度 ±180' }
    const km = distance(a, b)
    const brg = bearing(a, b)
    const v = Math.max(1, Number(speed) || 900)
    return { ok: true as const, km, brg, hours: km / v, a, b }
  }, [lat1, lon1, lat2, lon2, speed])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`起点：${result.a.lat.toFixed(4)}, ${result.a.lon.toFixed(4)}`)
    lines.push(`终点：${result.b.lat.toFixed(4)}, ${result.b.lon.toFixed(4)}`)
    lines.push(`球面距离：${result.km.toFixed(3)} km`)
    lines.push(`折合：${(result.km * 0.621371).toFixed(2)} 英里 / ${(result.km / 1.852).toFixed(2)} 海里`)
    lines.push(`初始方位角：${result.brg.toFixed(1)}°（${compass(result.brg)}）`)
    lines.push(`按 ${Number(speed) || 900} km/h 计：${Math.floor(result.hours)} 小时 ${Math.round((result.hours % 1) * 60)} 分`)
    lines.push(`跨 1 度纬度约 111.2 km，本次跨度：${Math.abs(result.b.lat - result.a.lat).toFixed(2)}°`)
    return lines.join('\n')
  }, [result, speed])

  return (
    <ToolLayout
      title="经纬度球面距离"
      description="用 Haversine 公式算两点大圆距离，同时给出初始方位角与飞行时间估算（按平均速度）。"
    >
      <Panel title="起点">
        <div className="grid2">
          <Field label="纬度">
            <Input value={lat1} onChange={setLat1} type="number" step={0.0001} ariaLabel="起点纬度" />
          </Field>
          <Field label="经度">
            <Input value={lon1} onChange={setLon1} type="number" step={0.0001} ariaLabel="起点经度" />
          </Field>
        </div>
      </Panel>

      <Panel title="终点">
        <div className="grid2">
          <Field label="纬度">
            <Input value={lat2} onChange={setLat2} type="number" step={0.0001} ariaLabel="终点纬度" />
          </Field>
          <Field label="经度">
            <Input value={lon2} onChange={setLon2} type="number" step={0.0001} ariaLabel="终点经度" />
          </Field>
          <Field label="平均速度（km/h）" hint="客机巡航约 850–950">
            <Input value={speed} onChange={setSpeed} type="number" min={1} ariaLabel="平均速度" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="汇总">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.km.toFixed(1)} km</span>
            <span className="chip mono">方位 {result.brg.toFixed(0)}°</span>
            <span className="chip mono">{result.hours.toFixed(1)} 小时</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>英里 / 海里</td><td className="mono">{(result.km * 0.621371).toFixed(1)} / {(result.km / 1.852).toFixed(1)}</td></tr>
              <tr><td>方位</td><td className="mono">{result.brg.toFixed(2)}° {compass(result.brg)}</td></tr>
              <tr><td>往返距离</td><td className="mono">{(result.km * 2).toFixed(1)} km</td></tr>
              <tr><td>绕地周长占比</td><td className="mono">{((result.km / 40075) * 100).toFixed(3)}%</td></tr>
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
          <li>Haversine 假设地球为正球体，取平均半径 6371.0088 km，与真实椭球误差通常在 0.5% 以内。</li>
          <li>方位角是起点指向终点的初始航向，沿大圆飞行途中会持续变化。</li>
          <li>飞行时间只按平均速度折算，不含起降、绕飞与航线绕行。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
