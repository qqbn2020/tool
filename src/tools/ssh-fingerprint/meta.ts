import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ssh-fingerprint',
  name: 'SSH 公钥指纹计算',
  category: '安全',
  description: '粘贴 OpenSSH 公钥，算出 SHA256 与 MD5 指纹、密钥位长，用来核对服务器指纹',
  keywords: ['ssh', '公钥', '指纹', 'fingerprint', 'sha256'],
  icon: 'fingerprint',
  color: '#334155',
  order: 317,
}
