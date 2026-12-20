import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'docker-run-gen',
  name: 'docker run 命令生成',
  category: '开发',
  description: '把镜像、端口、挂载、环境变量与重启策略拼成一条可复制的 docker run 命令',
  keywords: ['docker', 'run', '容器', '命令'],
  icon: 'terminal',
  color: '#0e7490',
  order: 381,
}
