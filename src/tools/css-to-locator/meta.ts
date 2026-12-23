import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'css-to-locator',
  name: 'CSS 选择器转 XPath 与定位代码',
  category: '开发',
  description: '把 #app > .item:nth-child(2) 这类 CSS 选择器转成等价 XPath，并生成 Selenium、Playwright、Puppeteer 定位代码',
  keywords: ['css', '选择器', 'xpath', 'selenium', 'playwright', 'puppeteer', '爬虫', '定位'],
  icon: 'search',
  color: '#0ea5e9',
  order: 1123,
}
