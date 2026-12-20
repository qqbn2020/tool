import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }
type Dict = { [key: string]: Json }

const SAMPLE_TOML = `# 应用配置
title = "ToolHub"
version = "1.2.0"
enabled = true
max_retry = 3
ratio = 0.75
tags = ["dev", "web"]

[server]
host = "0.0.0.0"
ports = [80, 443]
log = { level = "info", rotate = "daily" }

[[jobs]]
name = "backup"
cron = "0 3 * * *"

[[jobs]]
name = "clean"
cron = "0 4 * * *"
`

const SAMPLE_JSON = `{
  "title": "ToolHub",
  "server": {
    "host": "0.0.0.0",
    "ports": [80, 443]
  },
  "jobs": [
    { "name": "backup", "cron": "0 3 * * *" },
    { "name": "clean", "cron": "0 4 * * *" }
  ]
}`

class TomlError extends Error {}

function skipWs(source: string, index: number): number {
  let i = index
  while (i < source.length && (source[i] === ' ' || source[i] === '\t' || source[i] === '\n' || source[i] === '\r')) i++
  return i
}

function readBasicString(source: string, index: number): [string, number] {
  const multi = source.startsWith('"""', index)
  let i = index + (multi ? 3 : 1)
  let out = ''
  while (i < source.length) {
    if (multi && source.startsWith('"""', i)) return [out, i + 3]
    if (!multi && source[i] === '"') return [out, i + 1]
    if (!multi && source[i] === '\n') throw new TomlError('字符串未闭合：缺少结尾的双引号')
    if (source[i] === '\\') {
      const next = source[i + 1]
      const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', b: '\b', f: '\f' }
      if (next === 'u') {
        out += String.fromCharCode(parseInt(source.slice(i + 2, i + 6), 16))
        i += 6
        continue
      }
      if (next === 'U') {
        out += String.fromCodePoint(parseInt(source.slice(i + 2, i + 10), 16))
        i += 10
        continue
      }
      if (next === 'n' && multi) {
        out += '\n'
        i += 2
        continue
      }
      if (next in map) {
        out += map[next]
        i += 2
        continue
      }
      out += next ?? ''
      i += 2
      continue
    }
    out += source[i]
    i++
  }
  throw new TomlError('字符串未闭合')
}

function readLiteralString(source: string, index: number): [string, number] {
  const multi = source.startsWith("'''", index)
  let i = index + (multi ? 3 : 1)
  const end = multi ? "'''" : "'"
  const close = source.indexOf(end, i)
  if (close < 0) throw new TomlError('字面量字符串未闭合')
  return [source.slice(i, close), close + end.length]
}

function parseBareValue(raw: string): Json {
  const token = raw.trim()
  if (token === 'true') return true
  if (token === 'false') return false
  const clean = token.replace(/_/g, '')
  if (/^[+-]?0x[0-9a-f]+$/i.test(clean)) {
    const sign = clean.startsWith('-') ? -1 : 1
    return sign * parseInt(clean.replace(/^[+-]?0x/i, ''), 16)
  }
  if (/^[+-]?0o[0-7]+$/i.test(clean)) {
    const sign = clean.startsWith('-') ? -1 : 1
    return sign * parseInt(clean.replace(/^[+-]?0o/i, ''), 8)
  }
  if (/^[+-]?0b[01]+$/i.test(clean)) {
    const sign = clean.startsWith('-') ? -1 : 1
    return sign * parseInt(clean.replace(/^[+-]?0b/i, ''), 2)
  }
  if (/^[+-]?(inf|nan)$/i.test(clean)) return clean.replace(/[+-]/, '').toLowerCase() === 'nan' ? NaN : clean.startsWith('-') ? -Infinity : Infinity
  if (/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(clean)) return Number(clean)
  if (/^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(token) || /^\d{2}:\d{2}(:\d{2})?/.test(token)) return token
  throw new TomlError(`无法识别的值：${token}`)
}

function parseValueAt(source: string, index: number): [Json, number] {
  let i = skipWs(source, index)
  const char = source[i]
  if (char === '"') return readBasicString(source, i)
  if (char === "'") return readLiteralString(source, i)
  if (char === '[') {
    const list: Json[] = []
    i++
    for (;;) {
      i = skipWs(source, i)
      if (source[i] === ']') return [list, i + 1]
      const [value, next] = parseValueAt(source, i)
      list.push(value)
      i = skipWs(source, next)
      if (source[i] === ',') {
        i++
        continue
      }
      if (source[i] === ']') return [list, i + 1]
      throw new TomlError('数组格式错误：缺少逗号或右方括号')
    }
  }
  if (char === '{') {
    const table: Dict = {}
    i++
    for (;;) {
      i = skipWs(source, i)
      if (source[i] === '}') return [table, i + 1]
      const keyStart = i
      while (i < source.length && source[i] !== '=' && source[i] !== '\n') i++
      const key = source.slice(keyStart, i).trim().replace(/^["']|["']$/g, '')
      if (source[i] !== '=') throw new TomlError('内联表格式错误：缺少等号')
      const [value, next] = parseValueAt(source, i + 1)
      table[key] = value
      i = skipWs(source, next)
      if (source[i] === ',') {
        i++
        continue
      }
      if (source[i] === '}') return [table, i + 1]
      throw new TomlError('内联表格式错误：缺少逗号或右花括号')
    }
  }
  let end = i
  while (end < source.length && !',]}\n\r'.includes(source[end])) end++
  return [parseBareValue(source.slice(i, end)), end]
}

function stripComment(line: string): string {
  let inBasic = false
  let inLiteral = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '\\' && inBasic) {
      i++
      continue
    }
    if (char === '"' && !inLiteral) inBasic = !inBasic
    else if (char === "'" && !inBasic) inLiteral = !inLiteral
    else if (char === '#' && !inBasic && !inLiteral) return line.slice(0, i)
  }
  return line
}

function splitKey(raw: string): string[] {
  return raw
    .split('.')
    .map(part => part.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
}

function ensureTable(root: Dict, path: string[]): Dict {
  let node: Dict = root
  for (const key of path) {
    const existing = node[key]
    if (Array.isArray(existing)) {
      const last = existing[existing.length - 1]
      node = (last ?? {}) as Dict
    } else if (existing && typeof existing === 'object') {
      node = existing as Dict
    } else {
      const created: Dict = {}
      node[key] = created
      node = created
    }
  }
  return node
}

function ensureTableArray(root: Dict, path: string[]): Dict {
  const parent = ensureTable(root, path.slice(0, -1))
  const key = path[path.length - 1]
  const list = parent[key]
  if (!Array.isArray(list)) parent[key] = [] as Json[]
  const arr = parent[key] as Json[]
  const created: Dict = {}
  arr.push(created)
  return created
}

function parseToml(source: string): Dict {
  const root: Dict = {}
  let current: Dict = root
  const rawLines = source.replace(/\r\n?/g, '\n').split('\n')
  for (let index = 0; index < rawLines.length; index++) {
    const line = stripComment(rawLines[index]).trim()
    if (!line) continue
    if (line.startsWith('[[') && line.endsWith(']]')) {
      current = ensureTableArray(root, splitKey(line.slice(2, -2)))
      continue
    }
    if (line.startsWith('[') && line.endsWith(']')) {
      current = ensureTable(root, splitKey(line.slice(1, -1)))
      continue
    }
    const eq = line.indexOf('=')
    if (eq < 0) throw new TomlError(`第 ${index + 1} 行缺少等号：${line}`)
    const keyPath = splitKey(line.slice(0, eq))
    let rest = line.slice(eq + 1)
    // 多行数组 / 多行字符串：把后续行拼进来直到括号或引号闭合
    const needsMore = (text: string) => {
      const trimmed = text.trim()
      if (trimmed.startsWith('"""') && !trimmed.endsWith('"""')) return true
      if (trimmed.startsWith("'''") && !trimmed.endsWith("'''")) return true
      let depth = 0
      let inString = false
      for (let i = 0; i < trimmed.length; i++) {
        const char = trimmed[i]
        if (char === '\\' && inString) {
          i++
          continue
        }
        if (char === '"') inString = !inString
        else if (!inString && char === '[') depth++
        else if (!inString && char === ']') depth--
      }
      return depth > 0
    }
    while (needsMore(rest) && index + 1 < rawLines.length) {
      index++
      rest += `\n${stripComment(rawLines[index])}`
    }
    const [value, next] = parseValueAt(rest, 0)
    const tail = rest.slice(next).trim()
    if (tail && tail !== ',') throw new TomlError(`第 ${index + 1} 行有多余内容：${tail}`)
    ensureTable(current, keyPath.slice(0, -1))[keyPath[keyPath.length - 1]] = value
  }
  return root
}

function isDict(value: Json): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function tomlKey(key: string): string {
  return /^[A-Za-z0-9_-]+$/.test(key) ? key : JSON.stringify(key)
}

function tomlValue(value: Json): string {
  if (value === null) return '""'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return 'nan'
    if (!Number.isFinite(value)) return value > 0 ? 'inf' : '-inf'
    return String(value)
  }
  if (typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return `[${value.map(tomlValue).join(', ')}]`
  const entries = Object.entries(value).map(([key, item]) => `${tomlKey(key)} = ${tomlValue(item)}`)
  return `{ ${entries.join(', ')} }`
}

function toToml(data: Dict, prefix: string[] = [], headerKind: '' | 'table' | 'aot' = ''): string {
  const blocks: string[] = []
  const scalars: string[] = []
  const children: { key: string; value: Json }[] = []
  for (const [key, value] of Object.entries(data)) {
    if (isDict(value)) children.push({ key, value })
    else if (Array.isArray(value) && value.length > 0 && value.every(isDict)) children.push({ key, value })
    else scalars.push(`${tomlKey(key)} = ${tomlValue(value)}`)
  }
  const header = prefix.length
    ? headerKind === 'aot'
      ? `[[${prefix.map(tomlKey).join('.')}]]`
      : `[${prefix.map(tomlKey).join('.')}]`
    : ''
  const block = [header, ...scalars].filter(Boolean).join('\n')
  if (block) blocks.push(block)
  for (const child of children) {
    const path = [...prefix, child.key]
    if (isDict(child.value)) {
      blocks.push(toToml(child.value, path, 'table'))
    } else {
      for (const item of child.value as Dict[]) {
        blocks.push(toToml(item, path, 'aot'))
      }
    }
  }
  return blocks.join('\n\n')
}

export default function TomlJsonTool() {
  const toast = useToast()
  const [mode, setMode] = useState<'toml' | 'json'>('toml')
  const [input, setInput] = useState(SAMPLE_TOML)

  const result = useMemo(() => {
    try {
      if (!input.trim()) return { output: '', error: '' }
      if (mode === 'toml') {
        const data = parseToml(input)
        return { output: JSON.stringify(data, null, 2), error: '' }
      }
      const data = JSON.parse(input) as Json
      if (!isDict(data)) return { output: '', error: '顶层必须是对象（TOML 没有数组根节点）' }
      return { output: toToml(data).trim(), error: '' }
    } catch (error) {
      return { output: '', error: error instanceof Error ? error.message : String(error) }
    }
  }, [mode, input])

  return (
    <ToolLayout
      title="TOML ↔ JSON 转换"
      description="Cargo.toml、pyproject.toml 这类配置和 JSON 互转，浏览器本地解析，不上传"
    >
      <Panel title="方向">
        <Segmented
          value={mode}
          onChange={value => {
            setMode(value)
            setInput(value === 'toml' ? SAMPLE_TOML : SAMPLE_JSON)
          }}
          options={[
            { value: 'toml', label: 'TOML → JSON' },
            { value: 'json', label: 'JSON → TOML' },
          ]}
        />
        <div className="row" style={{ marginTop: 10 }}>
          <Button variant="ghost" onClick={() => setInput(mode === 'toml' ? SAMPLE_TOML : SAMPLE_JSON)}>
            填入示例
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              if (!result.output) {
                toast('没有可复制的结果', 'error')
                return
              }
              const ok = await copyText(result.output)
              toast(ok ? '已复制结果' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title={mode === 'toml' ? 'TOML 输入' : 'JSON 输入'}>
        <TextBox value={input} onChange={setInput} rows={14} placeholder={mode === 'toml' ? 'title = "demo"' : '{ "title": "demo" }'} />
      </Panel>

      <Panel
        title={mode === 'toml' ? 'JSON 输出' : 'TOML 输出'}
        action={result.error ? <span className="chip" style={{ color: 'var(--danger)' }}>解析失败</span> : <span className="chip chip-ok">转换成功</span>}
      >
        {result.error ? (
          <div style={{ color: 'var(--danger)', fontSize: 13, lineHeight: 1.7 }}>{result.error}</div>
        ) : (
          <ResultBox value={result.output} rows={16} />
        )}
      </Panel>

      <Panel title="支持范围">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>表 `[table]`、表数组 `[[array]]`、内联表 `&#123; a = 1 &#125;`、嵌套数组、点号键 `a.b.c`。</li>
          <li>基本字符串、字面量字符串、多行 `"""…"""` 与 `'''…'''`、`\uXXXX` / `\UXXXXXXXX` 转义。</li>
          <li>十进制 / 十六进制 / 八进制 / 二进制整数（含下划线分隔）、浮点、`inf` / `nan`。</li>
          <li>日期时间按字符串原样保留（如 `1979-05-27T07:32:00Z`），不做时区换算。</li>
          <li>JSON 转 TOML 时，对象数组输出为 `[[table]]`；顶层数组无法表示，会直接报错。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
