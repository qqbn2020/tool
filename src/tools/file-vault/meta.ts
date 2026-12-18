import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'file-vault',
  name: '文件加密保险箱',
  category: '安全',
  description: 'AES-256-GCM 认证加密任意文件，口令派生密钥，可下载加密容器',
  keywords: ['文件', '加密', '解密', 'aes', 'vault', '保险箱', 'gcm'],
  icon: 'folder',
  color: '#059669',
  order: 15,
}
