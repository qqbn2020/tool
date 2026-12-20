import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'tel', label: '手机号', def: '' },
  { key: 'body', label: '短信内容', def: '' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'SMSTO:' + v.tel + ':' + v.body

export default function Tool() {
  return <QrTool description='生成短信二维码，扫码预填号码与内容。' fields={fields} build={build} />
}
