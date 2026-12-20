import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'name', label: '姓名', def: '' },
  { key: 'org', label: '公司', def: '' },
  { key: 'tel', label: '电话', def: '' },
  { key: 'email', label: '邮箱', def: '' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'BEGIN:VCARD\nVERSION:3.0\nFN:' + v.name + '\nORG:' + v.org + '\nTEL:' + v.tel + '\nEMAIL:' + v.email + '\nEND:VCARD'

export default function Tool() {
  return <QrTool description='生成电子名片二维码，扫码可添加联系人。' fields={fields} build={build} />
}
