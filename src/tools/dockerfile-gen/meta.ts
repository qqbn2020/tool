import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'dockerfile-gen',
  name: 'Dockerfile 生成',
  category: '开发',
  description: '按 Node / PHP / Nginx / Python / Go 场景生成多阶段 Dockerfile，含非 root 用户、健康检查与 .dockerignore',
  keywords: ['docker', 'dockerfile', 'node', 'php', 'nginx', '多阶段构建'],
  icon: 'gear',
  color: '#0e7490',
  order: 235,
}
