import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'to', label: '收件邮箱', def: '' },
  { key: 'subject', label: '主题', def: '' },
  { key: 'body', label: '正文', def: '' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'mailto:' + v.to + '?subject=' + encodeURIComponent(v.subject) + '&body=' + encodeURIComponent(v.body)

export default function Tool() {
  return <QrTool description='生成邮件二维码，扫码预填收件人与主题。' fields={fields} build={build} />
}
