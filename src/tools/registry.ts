import { lazy } from 'react'
import type { ToolDefinition, ToolMeta } from '../shared/types'

/**
 * 插件注册表：自动扫描每个工具目录下的 meta.ts 与 index.tsx
 * 新增一个工具 = 建一个目录，放 meta.ts + index.tsx，无需改动此处或主程序。
 */
const metaModules = import.meta.glob<ToolMeta>('./*/meta.ts', {
  eager: true,
  import: 'meta',
})

const componentModules = import.meta.glob<{ default: ToolDefinition['component'] }>(
  './*/index.tsx',
)

export const tools: ToolDefinition[] = Object.entries(metaModules)
  .map(([path, meta]) => {
    const dir = path.replace('./', '').replace('/meta.ts', '')
    const loader = componentModules[`./${dir}/index.tsx`]
    if (!loader) {
      console.warn(`[registry] 工具 ${meta.id} 缺少 index.tsx，已跳过`)
      return null
    }
    return { ...meta, component: lazy(loader) } as ToolDefinition
  })
  .filter((tool): tool is ToolDefinition => tool !== null)
  .sort((a, b) => a.order - b.order)

export const getTool = (id: string): ToolDefinition | undefined =>
  tools.find((tool) => tool.id === id)
