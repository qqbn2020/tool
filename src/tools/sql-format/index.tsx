import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const KEYWORDS = [
  'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'CREATE TABLE', 'ALTER TABLE',
  'DROP TABLE', 'DELETE FROM', 'INSERT INTO', 'GROUP BY', 'ORDER BY', 'UNION ALL',
  'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'CROSS JOIN', 'PRIMARY KEY',
  'FOREIGN KEY', 'IS NOT NULL', 'IS NULL', 'ON DUPLICATE KEY UPDATE',
  'SELECT', 'FROM', 'WHERE', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'INSERT', 'VALUES',
  'UPDATE', 'SET', 'DELETE', 'JOIN', 'ON', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'BETWEEN',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'AS', 'DISTINCT', 'DESC', 'ASC', 'NULL',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'RETURNING', 'IF', 'EXISTS', 'DEFAULT',
]

const BREAK_BEFORE = [
  'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET',
  'UNION ALL', 'UNION', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
  'RETURNING', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'CROSS JOIN',
  'JOIN', 'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE',
]

const PLACEHOLDER = '\u0001'
const escaped = (word: string) => word.replace(/ /g, '\\s+')
const keywordRe = new RegExp(
  `\\b(${[...KEYWORDS].sort((a, b) => b.length - a.length).map(escaped).join('|')})\\b`,
  'gi',
)

/** 把字符串与注释替换为占位符，避免被关键字替换与空白压缩破坏 */
function protect(sql: string) {
  const store: string[] = []
  const text = sql.replace(
    /('(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.|"")*"|`(?:[^`]|``)*`|--[^\n]*|\/\*[\s\S]*?\*\/)/g,
    (match) => {
      store.push(match)
      return `${PLACEHOLDER}${store.length - 1}${PLACEHOLDER}`
    },
  )
  const restore = (value: string) =>
    value.replace(new RegExp(`${PLACEHOLDER}(\\d+)${PLACEHOLDER}`, 'g'), (_m, index: string) => store[Number(index)])
  return { text, restore }
}

function splitTopLevel(list: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const char of list) {
    if (char === '(') depth++
    if (char === ')') depth = Math.max(0, depth - 1)
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

function uppercaseKeywords(sql: string): string {
  return sql.replace(keywordRe, (match) => match.toUpperCase().replace(/\s+/g, ' '))
}

/** 压缩为单行 */
function minifySql(raw: string): string {
  const { text, restore } = protect(raw)
  const compact = text
    .replace(/\s+/g, ' ')
    .replace(/\s*([(),;])\s*/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .trim()
  return restore(uppercaseKeywords(compact))
}

/** 美化格式化 */
function formatSql(raw: string): string {
  const { text, restore } = protect(raw)
  let sql = uppercaseKeywords(text.replace(/\s+/g, ' ').trim())

  const breakRe = new RegExp(
    `\\s+(${[...BREAK_BEFORE].sort((a, b) => b.length - a.length).map(escaped).join('|')})\\b`,
    'g',
  )
  sql = sql.replace(breakRe, (_match, keyword: string) => `\n${keyword}`)

  sql = sql.replace(/\s+(AND|OR)\s+/g, '\n  $1 ')
  sql = sql.replace(/\s*(<=|>=|<>|!=|=|<|>)\s*/g, ' $1 ')
  sql = sql.replace(/,\s*/g, ', ')

  sql = sql.replace(/(^|\n)(SELECT)\s+([^\n]+)/g, (_match, prefix: string, select: string, list: string) => {
    const columns = splitTopLevel(list)
    if (columns.length <= 1) return `${prefix}${select} ${list}`
    return `${prefix}${select} ${columns.join(',\n  ')}`
  })

  sql = sql.replace(/;\s*/g, ';\n')

  const lines = sql
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line, index, array) => line.trim() || (index > 0 && array[index - 1].trim()))

  return restore(lines.join('\n').replace(/\n{3,}/g, '\n\n').trim())
}

const SAMPLE =
  'select u.id,u.name,count(o.id) as order_count from users u left join orders o on o.user_id=u.id where u.status=1 and u.created_at>\'2026-01-01\' group by u.id,u.name order by order_count desc limit 20'

export default function SqlFormatTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'format' | 'minify'>('format')
  const toast = useToast()

  const output = useMemo(() => {
    if (!input.trim()) return ''
    try {
      return mode === 'format' ? formatSql(input) : minifySql(input)
    } catch {
      return input
    }
  }, [input, mode])

  return (
    <ToolLayout title="SQL 格式化" description="粘贴 SQL 自动美化：关键字大写、子句换行、SELECT 列缩进，支持一键压缩">
      <Panel
        title="SQL 输入"
        action={
          <div className="row">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'format', label: '格式化' },
                { value: 'minify', label: '压缩' },
              ]}
            />
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} placeholder="select * from users where id = 1" rows={8} />
      </Panel>

      <Panel
        title="格式化结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制 SQL', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={14} placeholder="格式化后的 SQL 会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
