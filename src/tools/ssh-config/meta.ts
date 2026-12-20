import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'ssh-config',
  name: 'SSH config 生成',
  category: '开发',
  description: '生成 ~/.ssh/config 主机块，支持跳板机、端口转发、密钥文件与保活参数',
  keywords: ['ssh', 'config', '跳板机', '隧道', '运维'],
  icon: 'key',
  color: '#1e3a8a',
  order: 340,
}
