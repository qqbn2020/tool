import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const needsQuote = (text: string): boolean =>
  text === '' ||
  /^[\s]|[\s]$/.test(text) ||
  /^(true|false|null|yes|no|on|off|~)$/i.test(text) ||
  /^-?\d+(\.\d+)?$/.test(text) ||
  /[:#{}[\],&*?|<>=!%@`"']/.test(text)

const quote = (text: string): string => (needsQuote(text) ? JSON.stringify(text) : text)

const emit = (value: unknown, indent: number): string => {
  const pad = '  '.repeat(indent)
  if (value === null) return 'null'
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  if (typeof value === 'string') return quote(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const nested = emit(item, indent + 1).replace(/^\s+/, '')
          return `${pad}- ${nested}`
        }
        return `${pad}- ${emit(item, indent + 1)}`
      })
      .join('\n')
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    return entries
      .map(([key, item]) => {
        const name = quote(key)
        if (item !== null && typeof item === 'object' && Object.keys(item as object).length > 0) {
          return `${pad}${name}:\n${emit(item, indent + 1)}`
        }
        return `${pad}${name}: ${emit(item, indent)}`
      })
      .join('\n')
  }
  return 'null'
}

interface Line {
  indent: number
  content: string
  raw: number
}

const stripComment = (line: string): string => {
  let quoted: string | null = null
  for (let index = 0; index < line.length; index++) {
    const char = line[index]
    if (quoted) {
      if (char === quoted) quoted = null
      continue
    }
    if (char === '"' || char === "'") quoted = char
    else if (char === '#' && (index === 0 || /\s/.test(line[index - 1]))) return line.slice(0, index)
  }
  return line
}

const scalar = (text: string): unknown => {
  const value = text.trim()
  if (value === '' || value === '~' || value === 'null') return null
  if (/^(true|yes|on)$/i.test(value)) return true
  if (/^(false|no|off)$/i.test(value)) return false
  if (value.startsWith('"') && value.endsWith('"') && value.length > 1) {
    try {
      return JSON.parse(value)
    } catch {
      return value.slice(1, -1)
    }
  }
  if (value.startsWith("'") && value.endsWith("'") && value.length > 1) return value.slice(1, -1).replace(/''/g, "'")
  if (/^-?\d+$/.test(value)) return Number(value)
  if (/^-?\d*\.\d+([eE][-+]?\d+)?$/.test(value)) return Number(value)
  if (value.startsWith('[') || value.startsWith('{')) {
    try {
      return JSON.parse(value.replace(/'/g, '"'))
    } catch {
      return value
    }
  }
  return value
}

const parseYaml = (source: string): unknown => {
  const lines: Line[] = []
  source.split(/\r?\n/).forEach((rawLine, index) => {
    const withoutComment = stripComment(rawLine).replace(/\t/g, '  ')
    if (!withoutComment.trim()) return
    if (withoutComment.trim() === '---' || withoutComment.trim() === '...') return
    const indent = withoutComment.length - withoutComment.trimStart().length
    lines.push({ indent, content: withoutComment.trim(), raw: index + 1 })
  })
  if (lines.length === 0) return null

  const parseBlock = (start: number, indent: number): { value: unknown; next: number } => {
    const first = lines[start]
    if (first.content.startsWith('- ') || first.content === '-') {
      const list: unknown[] = []
      let index = start
      while (index < lines.length && lines[index].indent === indent && (lines[index].content.startsWith('- ') || lines[index].content === '-')) {
        const content = lines[index].content === '-' ? '' : lines[index].content.slice(2).trim()
        if (!content) {
          const nested = index + 1 < lines.length && lines[index + 1].indent > indent ? parseBlock(index + 1, lines[index + 1].indent) : { value: null, next: index + 1 }
          list.push(nested.value)
          index = nested.next
          continue
        }
        if (/^[^"'[\]]+\s*:(\s|$)/.test(content)) {
          const pair = content.match(/^([^:]+):\s*(.*)$/)
          const item: Record<string, unknown> = {}
          const key = (pair?.[1] ?? '').trim()
          const rest = pair?.[2] ?? ''
          if (rest) {
            item[key] = scalar(rest)
            index += 1
          } else {
            const nested = index + 1 < lines.length && lines[index + 1].indent > indent ? parseBlock(index + 1, lines[index + 1].indent) : { value: null, next: index + 1 }
            item[key] = nested.value
            index = nested.next
          }
          while (index < lines.length && lines[index].indent === indent + 2 && !lines[index].content.startsWith('- ')) {
            const extra = lines[index].content.match(/^([^:]+):\s*(.*)$/)
            if (!extra) break
            const extraKey = extra[1].trim()
            if (extra[2]) {
              item[extraKey] = scalar(extra[2])
              index += 1
            } else {
              const nested = index + 1 < lines.length && lines[index + 1].indent > lines[index].indent ? parseBlock(index + 1, lines[index + 1].indent) : { value: null, next: index + 1 }
              item[extraKey] = nested.value
              index = nested.next
            }
          }
          list.push(item)
          continue
        }
        list.push(scalar(content))
        index += 1
      }
      return { value: list, next: index }
    }

    const map: Record<string, unknown> = {}
    let index = start
    while (index < lines.length && lines[index].indent === indent && !lines[index].content.startsWith('- ')) {
      const match = lines[index].content.match(/^(".*?"|'.*?'|[^:]+):\s*(.*)$/)
      if (!match) {
        throw new Error(`第 ${lines[index].raw} 行无法解析：${lines[index].content}`)
      }
      const key = String(scalar(match[1]))
      const rest = match[2]
      if (rest.trim() === '' || rest.trim() === '|' || rest.trim() === '>') {
        if (index + 1 < lines.length && lines[index + 1].indent > indent) {
          const nested = parseBlock(index + 1, lines[index + 1].indent)
          map[key] = nested.value
          index = nested.next
        } else {
          map[key] = null
          index += 1
        }
      } else {
        map[key] = scalar(rest)
        index += 1
      }
    }
    return { value: map, next: index }
  }

  const result = parseBlock(0, lines[0].indent)
  if (result.next < lines.length) {
    throw new Error(`第 ${lines[result.next].raw} 行缩进不一致，无法归入上一级`)
  }
  return result.value
}

const SAMPLE_JSON = `{
  "name": "toolhub",
  "version": "1.4.2",
  "private": true,
  "enabled": false,
  "server": {
    "host": "127.0.0.1",
    "port": 8080,
    "timeout": 30
  },
  "plugins": ["eslint", "typescript"],
  "keywords": []
}`

export default function JsonYamlTool() {
  const [mode, setMode] = useState<'toYaml' | 'toJson'>('toYaml')
  const [raw, setRaw] = useState(SAMPLE_JSON)
  const toast = useToast()

  const out = useMemo(() => {
    try {
      if (mode === 'toYaml') {
        const data = JSON.parse(raw)
        return { error: '', value: emit(data, 0) }
      }
      const data = parseYaml(raw)
      return { error: '', value: JSON.stringify(data, null, 2) }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '转换失败', value: '' }
    }
  }, [mode, raw])

  return (
    <ToolLayout title="JSON ↔ YAML" description="改 K8s / CI 配置时来回转格式，比手改缩进靠谱">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => {
              const next = value as 'toYaml' | 'toJson'
              setMode(next)
              setRaw(next === 'toYaml' ? SAMPLE_JSON : 'server:\n  host: 127.0.0.1\n  port: 8080\nplugins:\n  - eslint\n  - vite\n')
            }}
            options={[
              { value: 'toYaml', label: 'JSON → YAML' },
              { value: 'toJson', label: 'YAML → JSON' },
            ]}
          />
        }
      >
        <Field label={mode === 'toYaml' ? 'JSON' : 'YAML'} hint={mode === 'toYaml' ? '需要是合法 JSON' : '块格式，支持注释与列表'}>
          <TextBox value={raw} onChange={setRaw} rows={12} placeholder={mode === 'toYaml' ? '{"a":1}' : 'a: 1'} />
        </Field>
        <div className="row" style={{ marginTop: 12 }}>
          <Button
            variant="ghost"
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={14} />
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              YAML 解析只覆盖常用子集：映射、序列、注释、引号字符串与常见标量；锚点（<code className="mono">&amp;x</code> / <code className="mono">*x</code>）、
              多行字面块（<code className="mono">|</code> / <code className="mono">&gt;</code>）、多文档（<code className="mono">---</code>）只做占位处理，复杂文件建议用官方库。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
