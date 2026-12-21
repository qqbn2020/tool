import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'web-llm',
  name: '本地大模型对话',
  category: '开发',
  description: '在浏览器内运行小型大模型进行对话；首次需联网下载模型（数百 MB），支持随时停止与清空，问题不会上传服务器',
  keywords: ['大模型', 'llm', '本地对话', 'webllm', 'ai'],
  icon: 'sparkle',
  color: '#6366f1',
  order: 914,
}
