import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'slugify',
  name: 'URL 别名生成',
  category: '文本',
  description: '标题转成短横线连接的 slug：去重音、去标点、合并空格，可保留或移除中文，用于文章路径与锚点',
  keywords: ['slug', '别名', 'url', 'seo', '标题'],
  icon: 'link',
  color: '#0891b2',
  order: 197,
}
