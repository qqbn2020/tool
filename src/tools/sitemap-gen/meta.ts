import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sitemap-gen',
  name: 'sitemap 与 robots 生成',
  category: '开发',
  description: '粘贴 URL 列表生成 sitemap.xml 与配套 robots.txt，支持 lastmod、changefreq、priority 与分片提示',
  keywords: ['sitemap', 'robots', 'seo', '站点地图', '收录'],
  icon: 'sitemap',
  color: '#15803d',
  order: 280,
}
