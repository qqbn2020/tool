import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const PI = Math.PI
const A = 6378245.0
const EE = 0.00669342162296594323

const outOfChina = (lat: number, lon: number) => lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271

const transformLat = (x: number, y: number) => {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0
  ret += ((160.0 * Math.sin((y / 12.0) * PI) + 320 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0
  return ret
}

const transformLon = (x: number, y: number) => {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0
  ret += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0
  return ret
}

const wgs2gcj = (lat: number, lon: number) => {
  if (outOfChina(lat, lon)) return [lat, lon] as const
  let dLat = transformLat(lon - 105.0, lat - 35.0)
  let dLon = transformLon(lon - 105.0, lat - 35.0)
  const radLat = (lat / 180.0) * PI
  let magic = Math.sin(radLat)
  magic = 1 - EE * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI)
  dLon = (dLon * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * PI)
  return [lat + dLat, lon + dLon] as const
}

const gcj2wgs = (lat: number, lon: number) => {
  if (outOfChina(lat, lon)) return [lat, lon] as const
  let wLat = lat
  let wLon = lon
  for (let i = 0; i < 6; i++) {
    const [gLat, gLon] = wgs2gcj(wLat, wLon)
    wLat += lat - gLat
    wLon += lon - gLon
  }
  return [wLat, wLon] as const
}

const gcj2bd = (lat: number, lon: number) => {
  const z = Math.sqrt(lon * lon + lat * lat) + 0.00002 * Math.sin(lat * PI * 3000.0 / 180.0)
  const theta = Math.atan2(lat, lon) + 0.000003 * Math.cos(lon * PI * 3000.0 / 180.0)
  return [z * Math.sin(theta) + 0.006, z * Math.cos(theta) + 0.0065] as const
}

const bd2gcj = (lat: number, lon: number) => {
  const x = lon - 0.0065
  const y = lat - 0.006
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * PI * 3000.0 / 180.0)
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * PI * 3000.0 / 180.0)
  return [z * Math.sin(theta), z * Math.cos(theta)] as const
}

type Sys = 'wgs' | 'gcj' | 'bd'

export default function GeoCoordTool() {
  const [from, setFrom] = useState<Sys>('wgs')
  const [lat, setLat] = useState('39.9042')
  const [lon, setLon] = useState('116.4074')
  const toast = useToast()

  const result = useMemo(() => {
    const la = Number(lat)
    const lo = Number(lon)
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return { ok: false as const, error: '请输入有效的经纬度' }
    if (Math.abs(la) > 90 || Math.abs(lo) > 180) return { ok: false as const, error: '纬度需在 ±90，经度需在 ±180 之间' }
    const gcj = from === 'wgs' ? wgs2gcj(la, lo) : from === 'gcj' ? ([la, lo] as const) : bd2gcj(la, lo)
    const wgs = from === 'wgs' ? ([la, lo] as const) : gcj2wgs(gcj[0], gcj[1])
    const bd = from === 'bd' ? ([la, lo] as const) : gcj2bd(gcj[0], gcj[1])
    return { ok: true as const, wgs, gcj, bd }
  }, [from, lat, lon])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const line = (name: string, p: readonly [number, number]) => `${name}：${p[0].toFixed(6)}, ${p[1].toFixed(6)}`
    const lines: string[] = []
    lines.push('输入基准：' + (from === 'wgs' ? 'WGS84（GPS 原始）' : from === 'gcj' ? 'GCJ02（高德/腾讯）' : 'BD09（百度）'))
    lines.push('')
    lines.push(line('WGS84', result.wgs))
    lines.push(line('GCJ02', result.gcj))
    lines.push(line('BD09 ', result.bd))
    lines.push('')
    lines.push(`GCJ02 偏移量：${((result.gcj[0] - result.wgs[0]) * 111320).toFixed(1)} m 南北 / ${((result.gcj[1] - result.wgs[1]) * 111320 * Math.cos((result.wgs[0] * PI) / 180)).toFixed(1)} m 东西`)
    lines.push(`BD09 相对 GCJ02 偏移：约 ${Math.hypot(result.bd[0] - result.gcj[0], result.bd[1] - result.gcj[1]) * 111320 | 0} m`)
    if (outOfChina(result.wgs[0], result.wgs[1])) lines.push('提示：坐标在中国境外，GCJ02 不做偏移，三者数值相同或仅有百度自身偏移。')
    return lines.join('\n')
  }, [result, from])

  return (
    <ToolLayout
      title="坐标系互转与纠偏"
      description="WGS84（GPS）、GCJ02（高德/腾讯火星坐标）、BD09（百度）三者互转，解决地图点位偏移几百米的问题。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="源坐标系">
            <Segmented
              value={from}
              onChange={value => setFrom(value as Sys)}
              options={[
                { value: 'wgs', label: 'WGS84' },
                { value: 'gcj', label: 'GCJ02' },
                { value: 'bd', label: 'BD09' },
              ]}
            />
          </Field>
          <Field label="纬度">
            <Input value={lat} onChange={setLat} type="number" step={0.000001} ariaLabel="纬度" />
          </Field>
          <Field label="经度">
            <Input value={lon} onChange={setLon} type="number" step={0.000001} ariaLabel="经度" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="三套坐标">
          <table className="data-table">
            <thead>
              <tr><th>坐标系</th><th>纬度</th><th>经度</th></tr>
            </thead>
            <tbody>
              <tr><td>WGS84</td><td className="mono">{result.wgs[0].toFixed(6)}</td><td className="mono">{result.wgs[1].toFixed(6)}</td></tr>
              <tr><td>GCJ02</td><td className="mono">{result.gcj[0].toFixed(6)}</td><td className="mono">{result.gcj[1].toFixed(6)}</td></tr>
              <tr><td>BD09</td><td className="mono">{result.bd[0].toFixed(6)}</td><td className="mono">{result.bd[1].toFixed(6)}</td></tr>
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>GCJ02 是国家测绘局要求的加密坐标，国内偏移量通常 300–700 米，且随位置变化。</li>
          <li>BD09 在 GCJ02 基础上再做一次极坐标偏移，只能与百度地图互用。</li>
          <li>反算采用迭代逼近（6 次），误差小于 0.1 米，与常见 `gcoord`、`coordtransform` 结果一致。</li>
          <li>境外坐标不做 GCJ02 偏移，直接原样返回。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
