import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `{
  "APP_NAME": "ToolHub",
  "APP_ENV": "production",
  "APP_DEBUG": false,
  "database": {
    "host": "127.0.0.1",
    "port": 3306,
    "username": "root",
    "password": "p@ss word#1"
  },
  "redis": { "cache": { "host": "127.0.0.1", "port": 6379 } },
  "MAIL_FROM": "noreply@example.com",
  "EMPTY": null
}`

const needsQuote = (value: string): boolean => /[\s#"'\n]/.test(value) || value === ''

const flatten = (input: unknown, prefix: string, out: Array<[string, string]>, upper: boolean, sep: string): void => {
  if (input === null || input === undefined) {
    out.push([makeKey(prefix, upper), ''])
    return
  }
  if (Array.isArray(input)) {
    if (input.every((item) => typeof item !== 'object' || item === null)) {
      out.push([makeKey(prefix, upper), input.map((item) => String(item)).join(',')])
      return
    }
    input.forEach((item, index) => flatten(item, prefix ? `${prefix}${sep}${index}` : String(index), out, upper, sep))
    return
  }
  if (typeof input === 'object') {
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      flatten(value, prefix ? `${prefix}${sep}${key}` : key, out, upper, sep)
    }
    return
  }
  out.push([makeKey(prefix, upper), String(input)])
}

const makeKey = (key: string, upper: boolean): string => {
  const normalized = key.replace(/[^\w]+/g, '_').replace(/_+/g, '_')
  return upper ? normalized.toUpperCase() : normalized
}

const toLine = (key: string, value: string): string => {
  if (value === '') return `${key}=`
  if (needsQuote(value)) return `${key}="${value.replace(/"/g, '\\"')}"`
  return `${key}=${value}`
}

export default function JsonToEnvTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [upper, setUpper] = useState(true)
  const [sep, setSep] = useState('')
  const [direction, setDirection] = useState<'toEnv' | 'toJson'>('toEnv')
  const toast = useToast()

  const out = useMemo(() => {
    if (!raw.trim()) return { value: '', note: '粘贴内容后显示', count: 0 }
    if (direction === 'toEnv') {
      try {
        const parsed: unknown = JSON.parse(raw)
        const rows: Array<[string, string]> = []
        flatten(parsed, '', rows, upper, sep || '_')
        if (rows.length === 0) return { value: '', note: 'JSON 里没有可转换的键值', count: 0 }
        const text = rows.map(([key, value]) => toLine(key, value)).join('\n')
        return { value: text, note: `${rows.length} 个变量`, count: rows.length }
      } catch (err) {
        return { value: '', note: `JSON 解析失败：${err instanceof Error ? err.message : '语法错误'}`, count: 0 }
      }
    }
    const tree: Record<string, unknown> = {}
    let count = 0
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const match = trimmed.match(/^(?:export\s+)?([\w.]+)\s*=\s*(.*)$/)
      if (!match) continue
      const key = match[1]
      let value = match[2].trim()
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1).replace(/\\"/g, '"')
      }
      const parts = key.toLowerCase().split(/[._]/)
      let cursor = tree
      parts.forEach((part, index) => {
        if (index === parts.length - 1) {
          const typed: unknown = value === 'true' ? true : value === 'false' ? false : value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value
          cursor[part] = typed
        } else {
          if (typeof cursor[part] !== 'object' || cursor[part] === null) cursor[part] = {}
          cursor = cursor[part] as Record<string, unknown>
        }
      })
      count += 1
    }
    return { value: JSON.stringify(tree, null, 2), note: `${count} 行解析为 JSON`, count }
  }, [raw, upper, sep, direction])

  return (
    <ToolLayout title="JSON 转 .env" description="前后端配置互转：JSON 拍平成 env，env 也能反解成分组 JSON">
      <Panel
        title="输入"
        action={
          <Segmented
            value={direction}
            onChange={(value) => setDirection(value as 'toEnv' | 'toJson')}
            options={[
              { value: 'toEnv', label: 'JSON → .env' },
              { value: 'toJson', label: '.env → JSON' },
            ]}
          />
        }
      >
        <Field label={direction === 'toEnv' ? 'JSON 配置' : '.env 文本'} hint={out.note}>
          <TextBox value={raw} onChange={setRaw} rows={12} placeholder={direction === 'toEnv' ? '{ "APP_ENV": "local" }' : 'APP_ENV=local'} />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {direction === 'toEnv' && (
            <>
              <Segmented
                value={upper ? 'on' : 'off'}
                onChange={(value) => setUpper(value === 'on')}
                options={[
                  { value: 'on', label: '键名大写' },
                  { value: 'off', label: '保留大小写' },
                ]}
              />
              <Field label="分隔符" inline hint="嵌套层级用什么连">
                <Select
                  value={sep}
                  onChange={setSep}
                  options={[
                    { value: '', label: '_（APP_DATABASE_HOST）' },
                    { value: '.', label: '.（app.database.host）' },
                  ]}
                  ariaLabel="分隔符"
                />
              </Field>
            </>
          )}
          <Button variant="ghost" onClick={() => setRaw(SAMPLE)}>填入示例</Button>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={<Button variant="ghost" disabled={!out.value} onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out.value || out.note} rows={14} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          含空格、<code className="mono">#</code> 或引号的值会自动加双引号并转义；布尔值写成 <code className="mono">true/false</code>，
          null 写成空值。Laravel 的 env() 只认字符串，<code className="mono">false</code> 会被解析成布尔，需要小心 <code className="mono">""</code> 的区别。
        </p>
      </Panel>
    </ToolLayout>
  )
}
