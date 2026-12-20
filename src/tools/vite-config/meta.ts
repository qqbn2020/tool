import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'vite-config',
  name: 'vite.config 生成',
  category: '开发',
  description: '按框架、别名、代理与构建选项生成 vite.config.ts，省去翻文档拼配置',
  keywords: ['vite', '配置', 'proxy', 'alias', '构建'],
  icon: 'bolt',
  color: '#a855f7',
  order: 323,
}
