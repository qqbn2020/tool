import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
const outOfChina = (lng: number, lat: number) => !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55)
const transformLat = (x: number, y: number) => { let r = -100 + 2*x + 3*y + 0.2*y*y + 0.1*x*y + 0.2*Math.sqrt(Math.abs(x)); r += (20*Math.sin(6*x*Math.PI) + 20*Math.sin(2*x*Math.PI))*2/3; r += (20*Math.sin(y*Math.PI) + 40*Math.sin(y/3*Math.PI))*2/3; r += (160*Math.sin(y/12*Math.PI) + 320*Math.sin(y*Math.PI/30))*2/3; return r }
const transformLng = (x: number, y: number) => { let r = 300 + x + 2*y + 0.1*x*x + 0.1*x*y + 0.1*Math.sqrt(Math.abs(x)); r += (20*Math.sin(6*x*Math.PI) + 20*Math.sin(2*x*Math.PI))*2/3; r += (20*Math.sin(x*Math.PI) + 40*Math.sin(x/3*Math.PI))*2/3; r += (150*Math.sin(x/12*Math.PI) + 300*Math.sin(x/30*Math.PI))*2/3; return r }
const wgs2gcj = (lng: number, lat: number): [number, number] => {
  if (outOfChina(lng, lat)) return [lng, lat]
  const a = 6378245.0, ee = 0.00669342162296594323
  let dLat = transformLat(lng - 105.0, lat - 35.0), dLng = transformLng(lng - 105.0, lat - 35.0)
  const radLat = lat / 180.0 * Math.PI
  let magic = Math.sin(radLat); magic = 1 - ee * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI)
  dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI)
  return [lng + dLng, lat + dLat]
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const lng = v.lng, lat = v.lat
  let gcj: [number, number], bd: [number, number], wgs: [number, number]
  if (raw.from === 'wgs84') { gcj = wgs2gcj(lng, lat); wgs = [lng, lat] }
  else if (raw.from === 'gcj02') { gcj = [lng, lat]; wgs = [lng - (wgs2gcj(lng, lat)[0] - lng), lat - (wgs2gcj(lng, lat)[1] - lat)] }
  else { const x = lng - 0.0065, y = lat - 0.006; gcj = wgs2gcj(x, y); wgs = [x - (wgs2gcj(x,y)[0]-x), y - (wgs2gcj(x,y)[1]-y)] }
  bd = [gcj[0] + 0.0065 + 0.02*Math.sin(gcj[1]*Math.PI*3000/180)*Math.cos(gcj[0]*Math.PI*3000/180), gcj[1] + 0.006 + 0.02*Math.sin(gcj[0]*Math.PI*3000/180)*Math.cos(gcj[1]*Math.PI*3000/180)]
  return { rows: [['WGS84', wgs.map((x)=>x.toFixed(6)).join(', ')], ['GCJ02(高德/腾讯)', gcj.map((x)=>x.toFixed(6)).join(', ')], ['BD09(百度)', bd.map((x)=>x.toFixed(6)).join(', ')]], notes: 'GCJ02→WGS84 与 BD09→GCJ02 采用近似逆变换，仅供一般参考。' }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [
    { key: 'lng', label: '经度', def: '116.3974' },
    { key: 'lat', label: '纬度', def: '39.9093' },
    { key: 'from', label: '输入坐标系', def: 'wgs84', options: [{ value: 'wgs84', label: 'WGS84(GPS)' }, { value: 'gcj02', label: 'GCJ02(高德/腾讯)' }, { value: 'bd09', label: 'BD09(百度)' }] },
  ]
  return <CalcTool description='WGS84、GCJ02、BD09 坐标互转。' fields={fields} compute={compute} />
}