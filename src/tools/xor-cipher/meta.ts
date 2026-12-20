import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'xor-cipher',
  name: 'XOR 加解密',
  category: '安全',
  description: '文本与密钥逐字节异或，输出十六进制或 Base64，适合简单混淆与 CTF 练习',
  keywords: ['xor', '异或', '加解密', 'ctf', '混淆'],
  icon: 'lock',
  color: '#0f766e',
  order: 98,
}
