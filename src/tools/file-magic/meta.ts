import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'file-magic',
  name: '文件头魔数识别',
  category: '编码',
  description: '输入文件开头的十六进制字节，识别常见文件类型与 MIME。',
  keywords: ['文件头', '魔数', 'MIME', '签名', 'file magic'],
  icon: 'file',
  color: '#15803d',
  order: 558,
}