import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'sql-placeholder',
  name: 'SQL 占位符风格互转',
  category: '开发',
  description: '在 ? / :name / $1 / @p1 之间转换占位符，自动避开字符串、注释里的假问号，并列出参数顺序',
  keywords: ['sql', '占位符', '参数', 'prepared', 'pdo', 'jdbc', '绑定'],
  icon: 'database',
  color: '#2563eb',
  order: 1119,
}
