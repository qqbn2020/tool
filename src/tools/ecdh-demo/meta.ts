import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ecdh-demo',
  name: 'ECDH 密钥协商演示',
  category: '安全',
  description: '椭圆曲线 ECDH 密钥协商演示，双方生成密钥对交换公钥并通过 WebCrypto 算出同一共享密钥',
  keywords: ['ECDH','椭圆曲线','密钥交换','加密','WebCrypto','安全'],
  icon: 'key',
  color: '#10b981',
  order: 1044,
}
