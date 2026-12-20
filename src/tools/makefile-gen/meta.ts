import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'makefile-gen',
  name: 'Makefile 生成',
  category: '开发',
  description: '把安装、开发、构建、测试、部署命令收敛成 Makefile，团队用 make 一条命令跑完',
  keywords: ['makefile', 'make', '脚本', '构建', 'ci'],
  icon: 'terminal',
  color: '#0f766e',
  order: 325,
}
