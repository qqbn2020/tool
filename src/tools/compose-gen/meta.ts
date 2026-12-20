import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'compose-gen',
  name: 'docker-compose 生成',
  category: '开发',
  description: '勾选 Nginx、PHP-FPM、MySQL、Redis、Node 等服务，拼出可直接跑的 compose.yaml（含健康检查与依赖顺序）',
  keywords: ['docker', 'compose', '容器', 'nginx', 'mysql', 'redis'],
  icon: 'database',
  color: '#1d4ed8',
  order: 279,
}
