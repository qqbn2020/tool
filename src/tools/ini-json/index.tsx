import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Node = Record<string, unknown>

const coerce = (value: string): unknown => {
  const text = value.trim()
  if (/^(true|yes|on)$/i.test(text)) return true
  if (/^(false|no|off)$/i.test(text)) return false
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text)
  return text
}

const parseIni = (source: string): Node => {
  const root: Node = {}
  let current: Node = root
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith(';') || line.startsWith('#')) continue
    const section = line.match(/^\[(.+)\]$/)
    if (section) {
      const name = section[1].trim()
      const existing = root[name]
      current = existing && typeof existing === 'object' ? (existing as Node) : {}
      root[name] = current
      continue
    }
    const pair = line.match(/^([^=:]+)[=:](.*)$/)
    if (!pair) continue
    const key = pair[1].trim()
    const value = pair[2].trim()
    current[key] = coerce(value)
  }
  return root
}

const toIni = (data: unknown): string => {
  if (typeof data !== 'object' || data === null) throw new Error('JSON 顶层必须是对象')
  const lines: string[] = []
  const rootScalars: [string, unknown][] = []
  const sections: [string, Node][] = []
  for (const [key, value] of Object.entries(data as Node)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) sections.push([key, value as Node])
    else rootScalars.push([key, value])
  }
  for (const [key, value] of rootScalars) lines.push(`${key}=${Array.isArray(value) ? value.join(',') : String(value)}`)
  for (const [name, section] of sections) {
    if (lines.length) lines.push('')
    lines.push(`[${name}]`)
    for (const [key, value] of Object.entries(section)) {
      lines.push(`${key}=${value && typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    }
  }
  return lines.join('\n')
}

const SAMPLE = `; 应用配置
app_name = ToolHub
debug = true
version = 1.2

[database]
host = 127.0.0.1
port = 3306
pool_size = 20

[cache]
driver = redis
ttl = 3600
`

export default function IniJsonTool() {
  const [mode, setMode] = useState<'toJson' | 'toIni'>('toJson')
  const [raw, setRaw] = useState(SAMPLE)
  const toast = useToast()

  const out = useMemo(() => {
    try {
      if (mode === 'toJson') {
        const data = parseIni(raw)
        return { error: '', value: JSON.stringify(data, null, 2), note: '数字与 true/false 会自动转成对应类型，其余保持字符串' }
      }
      const data = JSON.parse(raw)
      return { error: '', value: toIni(data), note: '嵌套对象转成 [段落]，数组按逗号拼成一行' }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '转换失败', value: '', note: '' }
    }
  }, [mode, raw])

  return (
    <ToolLayout title="INI / Properties 转 JSON" description="老项目的 .ini、.properties 想搬进 JSON 配置，别再手抄一遍">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'toJson' | 'toIni')}
            options={[
              { value: 'toJson', label: 'INI → JSON' },
              { value: 'toIni', label: 'JSON → INI' },
            ]}
          />
        }
      >
        <Field label={mode === 'toJson' ? 'INI / properties 内容' : 'JSON'} hint={mode === 'toJson' ? '; 或 # 开头为注释' : '顶层需为对象'}>
          <TextBox value={raw} onChange={setRaw} rows={10} placeholder={mode === 'toJson' ? 'a=1' : '{"a":1}'} />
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
            <ResultBox value={out.value} rows={12} />
            <p className="faint" style={{ marginTop: 10 }}>{out.note}</p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
