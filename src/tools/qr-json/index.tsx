import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'json', label: 'JSON 内容', def: '{"key":"value"}' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => v.json || ''

export default function Tool() {
  return <QrTool description='把一段 JSON 数据编码成二维码。' fields={fields} build={build} />
}
