import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'lat', label: '纬度', def: '39.9042' },
  { key: 'lng', label: '经度', def: '116.4074' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'geo:' + v.lat + ',' + v.lng

export default function Tool() {
  return <QrTool description='生成地理位置二维码，扫码打开地图定位。' fields={fields} build={build} />
}
