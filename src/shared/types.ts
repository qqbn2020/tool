import type { ComponentType } from 'react'

export type ToolCategory = '文本' | '数学' | '编码' | '开发' | '图片' | '音视频' | '时间' | '生活' | '安全'

/** 工具元信息：由每个工具目录的 meta.ts 导出，用于导航、搜索与排序 */
export interface ToolMeta {
  id: string
  name: string
  category: ToolCategory
  description: string
  keywords: string[]
  /** FontAwesome 图标名（见 shared/lib/icons.ts 映射表） */
  icon: string
  /** 工具主题色，用于卡片图标渐变 */
  color: string
  order: number
}

/** 完整工具定义：元信息 + 懒加载组件 */
export interface ToolDefinition extends ToolMeta {
  component: ComponentType
}

export const CATEGORIES: ToolCategory[] = ['文本', '数学', '编码', '开发', '图片', '音视频', '时间', '生活', '安全']
