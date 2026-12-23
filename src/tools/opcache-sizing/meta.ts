import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'opcache-sizing',
  name: 'OPcache 内存估算',
  category: '开发',
  description: '按 PHP 文件数与平均体积估 OPcache 该给多少内存、max_accelerated_files 设多少，并判断命中率是否健康',
  keywords: ['opcache', 'php', 'max_accelerated_files', '内存', '命中率', 'ini'],
  icon: 'layers',
  color: '#0f766e',
  order: 1136,
}
