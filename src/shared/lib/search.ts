import type { ToolDefinition } from '../types'

/** 轻量打分搜索：名称优先，其次关键词、描述与分类 */
export function searchTools(list: ToolDefinition[], query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase()
  if (!q) return list

  const scored = list
    .map((tool) => {
      const name = tool.name.toLowerCase()
      let score = 0
      if (name === q) score = 120
      else if (name.startsWith(q)) score = 100
      else if (name.includes(q)) score = 80
      if (tool.keywords.some((k) => k.toLowerCase() === q)) score = Math.max(score, 74)
      else if (tool.keywords.some((k) => k.toLowerCase().includes(q))) score = Math.max(score, 52)
      if (tool.id.toLowerCase().includes(q)) score = Math.max(score, 48)
      if (tool.category.includes(q)) score = Math.max(score, 36)
      if (tool.description.toLowerCase().includes(q)) score = Math.max(score, 28)
      return { tool, score }
    })
    .filter((item) => item.score > 0)

  return scored.sort((a, b) => b.score - a.score || a.tool.order - b.tool.order).map((item) => item.tool)
}
