import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dockerignore-gen',
  name: '.dockerignore 生成',
  category: '开发',
  description: '按语言与项目习惯生成 .dockerignore，减小构建上下文并避免把密钥、依赖打进镜像',
  keywords: ['docker', 'dockerignore', '镜像', '构建上下文'],
  icon: 'gear',
  color: '#0284c7',
  order: 336,
}
