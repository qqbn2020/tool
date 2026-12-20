import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'wpa-psk',
  name: 'WPA 密码转 PSK',
  category: '安全',
  description: '按 SSID 与密码用 PBKDF2-SHA1 4096 轮算出 WPA/WPA2 的 64 位十六进制 PSK',
  keywords: ['wpa', 'psk', 'wifi', 'pbkdf2'],
  icon: 'lock',
  color: '#0369a1',
  order: 404,
}
