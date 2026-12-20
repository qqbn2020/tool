import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'tel', label: '电话号码', def: '' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'tel:' + v.tel

export default function Tool() {
  return <QrTool description='生成一键拨号二维码。' fields={fields} build={build} />
}
