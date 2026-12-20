import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Entry {
  key: string
  value: string
  line: number
  comment: string
  quoted: boolean
}

const parseEnv = (source: string): { entries: Entry[]; warnings: string[] } => {
  const entries: Entry[] = []
  const warnings: string[] = []
  const seen = new Map<string, number>()
  const lines = source.split(/\r?\n/)
  lines.forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) return
    const stripped = line.replace(/^export\s+/, '')
    const match = stripped.match(/^([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/)
    if (!match) {
      warnings.push(`第 ${index + 1} 行不是 KEY=VALUE，已跳过：${line.slice(0, 40)}`)
      return
    }
    const key = match[1]
    let rest = match[2]
    let quoted = false
    let comment = ''
    if (rest.startsWith('"') || rest.startsWith("'")) {
      const quote = rest[0]
      quoted = true
      let pointer = 1
      let value = ''
      while (pointer < rest.length && rest[pointer] !== quote) {
        if (quote === '"' && rest[pointer] === '\\' && pointer + 1 < rest.length) {
          const next = rest[pointer + 1]
          value += next === 'n' ? '\n' : next === 't' ? '\t' : next
          pointer += 2
          continue
        }
        value += rest[pointer]
        pointer += 1
      }
      rest = value
      const after = match[2].slice(pointer + 1).trim()
      if (after.startsWith('#')) comment = after.slice(1).trim()
    } else {
      const hashIndex = rest.indexOf(' #')
      if (hashIndex >= 0) {
        comment = rest.slice(hashIndex + 1).trim()
        rest = rest.slice(0, hashIndex)
      }
      rest = rest.trim()
    }
    if (seen.has(key)) warnings.push(`键 ${key} 重复定义（第 ${seen.get(key)} 行与第 ${index + 1} 行），以后者为准`)
    seen.set(key, index + 1)
    const existing = entries.findIndex((entry) => entry.key === key)
    const entry: Entry = { key, value: rest, line: index + 1, comment, quoted }
    if (existing >= 0) entries[existing] = entry
    else entries.push(entry)
  })
  return { entries, warnings }
}

const SAMPLE = `# 数据库
DB_HOST=127.0.0.1
DB_PORT=3306
export APP_ENV=production
APP_KEY="base64:abc\\n123"
MAIL_FROM=noreply@example.com # 发件人
EMPTY=
`

export default function DotenvTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const toast = useToast()

  const out = useMemo(() => {
    const { entries, warnings } = parseEnv(raw)
    const json: Record<string, string> = {}
    for (const entry of entries) json[entry.key] = entry.value
    return { entries, warnings, json: JSON.stringify(json, null, 2) }
  }, [raw])

  return (
    <ToolLayout title=".env 解析" description="把线上那份 .env 贴进来，一眼看清有多少空值、哪个键写了两遍、值里有没有多余引号">
      <Panel
        title=".env 内容"
        action={
          <Button
            variant="ghost"
            onClick={() => copyText(out.json).then((ok) => toast(ok ? '已复制 JSON' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制 JSON
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={9} placeholder="APP_ENV=production" />
      </Panel>

      <Panel title="解析结果">
        <ResultBox value={out.json} rows={9} />
        {out.warnings.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {out.warnings.map((warning) => (
              <p key={warning} className="faint" style={{ margin: '4px 0', color: 'var(--warning)' }}>
                · {warning}
              </p>
            ))}
          </div>
        )}
      </Panel>

      <Panel title={`键值明细（${out.entries.length} 个）`}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>行</th>
              <th style={{ width: 220 }}>键</th>
              <th>值</th>
              <th style={{ width: 90 }}>引号</th>
            </tr>
          </thead>
          <tbody>
            {out.entries.map((entry) => (
              <tr key={entry.key}>
                <td className="mono faint">{entry.line}</td>
                <td className="mono">{entry.key}</td>
                <td className="mono" style={{ wordBreak: 'break-all' }}>
                  {entry.value === '' ? <span className="faint">（空）</span> : entry.value}
                  {entry.comment && <span className="faint">　# {entry.comment}</span>}
                </td>
                <td className="faint">{entry.quoted ? '已去' : '无'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          记忆点：双引号里的 <code className="mono">\n</code> 会变成真实换行，单引号是纯字面量；不带引号时空格后的 <code className="mono">#</code> 才算注释。
          值一律当字符串处理——<code className="mono">DEBUG=false</code> 在多数框架里是真值，判断时要显式比较。
        </p>
      </Panel>
    </ToolLayout>
  )
}
