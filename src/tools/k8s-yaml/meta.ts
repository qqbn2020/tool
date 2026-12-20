import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'k8s-yaml',
  name: 'Kubernetes 清单生成',
  category: '开发',
  description: '按应用名、镜像、端口与资源限制生成 Deployment / Service / Ingress 三件套 YAML，附 kubectl 命令',
  keywords: ['k8s', 'kubernetes', 'yaml', 'deployment', 'ingress', '运维'],
  icon: 'database',
  color: '#1d4ed8',
  order: 289,
}
