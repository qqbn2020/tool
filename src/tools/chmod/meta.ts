import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'chmod',
  name: 'chmod 权限计算',
  category: '开发',
  description: '八进制权限（755）与符号权限（rwxr-xr-x）双向转换，逐位解释属主/组/其他人的读写执行与特殊位',
  keywords: ['chmod', '权限', '755', 'rwx', 'linux 权限'],
  icon: 'gear',
  color: '#7c3aed',
  order: 166,
}
