import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'backup-window',
  name: '备份窗口测算',
  category: '开发',
  description: '按数据量、压缩比与吞吐算出全备/增量耗时，看能不能塞进窗口',
  keywords: ['备份', 'backup', '备份窗口', '全量备份', '增量', 'mysqldump', 'xtrabackup', '恢复', 'rto', 'rpo', '存储'],
  icon: 'database',
  color: '#7c3aed',
  order: 1155,
}


