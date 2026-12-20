import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'ssid', label: 'WiFi 名称（SSID）', def: '' },
  { key: 'pwd', label: '密码', def: '' },
  { key: 'enc', label: '加密方式', def: 'WPA' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'WIFI:T:' + (v.enc || 'WPA') + ';S:' + v.ssid + ';P:' + v.pwd + ';;'

export default function Tool() {
  return <QrTool description='生成 WiFi 连接二维码，扫码即可连上网络。' fields={fields} build={build} notes='格式：WIFI:T:加密方式;S:名称;P:密码;; 注意特殊字符需转义。' />
}
