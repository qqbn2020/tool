import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'extract',
  name: '正则批量提取',
  category: '开发',
  description: '从大段文字里一次抽出邮箱、手机号、链接、IP、日期等目标内容，也可自定义正则与捕获组',
  keywords: ['正则', '提取', '邮箱', '手机号', '链接', '爬取', 'regex'],
  icon: 'search',
  color: '#0d9488',
  order: 52,
}
