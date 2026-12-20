import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'text', label: '文本或网址', def: 'https://github.com/qqbn2020/qqbn2020.github.io', placeholder: '输入要编码的内容' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => v.text || ''

export default function Tool() {
  return <QrTool description='把任意文本或网址生成二维码图片。' fields={fields} build={build} />
}
