import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'chrome-manifest-gen',
  name: '浏览器扩展 manifest 生成',
  category: '开发',
  description: '勾选权限、内容脚本与后台类型，直接生成 Manifest V3 的 manifest.json',
  keywords: ['chrome', 'extension', 'manifest', 'mv3', '扩展'],
  icon: 'code',
  color: '#1d4ed8',
  order: 379,
}
