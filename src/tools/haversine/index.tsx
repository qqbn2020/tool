import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
import { f2 } from '../../shared/runtime/lib'

const fields: CalcToolProps['fields'] = [
  { key: 'lat1', label: '点1 纬度', def: '39.9042' },
  { key: 'lon1', label: '点1 经度', def: '116.4074' },
  { key: 'lat2', label: '点2 纬度', def: '31.2304' },
  { key: 'lon2', label: '点2 经度', def: '121.4737' },
]

const compute: CalcToolProps['compute'] = (v) => {
      const R = 6371, rad = (x) => x * Math.PI / 180
      const dLat = rad(v.lat2 - v.lat1), dLon = rad(v.lon2 - v.lon1)
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(v.lat1)) * Math.cos(rad(v.lat2)) * Math.sin(dLon / 2) ** 2
      const d = 2 * R * Math.asin(Math.sqrt(a))
      return { rows: [['球面距离', f2(d) + ' km'], ['约合', f2(d * 1000) + ' m'], ['英里', f2(d * 0.621371) + ' mi']], chips: [f2(d) + ' km'] }
    }

export default function Tool() {
  return <CalcTool description='按经纬度算两点球面距离(Haversine)。' fields={fields} compute={compute} />
}
