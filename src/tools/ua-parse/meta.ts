import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ua-parse',
  name: 'UA 解析',
  category: '开发',
  description: '解析 User-Agent，识别浏览器内核、版本、操作系统与设备类型，默认读当前浏览器',
  keywords: ['user-agent', 'ua', '浏览器识别', '操作系统', '设备', 'debug'],
  icon: 'search',
  color: '#0284c7',
  order: 101,
}
