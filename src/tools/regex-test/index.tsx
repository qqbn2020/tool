import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import styles from './regex.module.css'

const FLAGS = ['g', 'i', 'm', 's', 'u'] as const

export default function RegexTestTool() {
  const [pattern, setPattern] = useState('\\b\\w+@\\w+\\.\\w+\\b')
  const [flags, setFlags] = useState<string[]>(['g'])
  const [text, setText] = useState('联系邮箱：hello@toolhub.dev 或 support@example.com')

  const toggleFlag = (flag: string) =>
    setFlags((prev) => (prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]))

  const { matches, error } = useMemo(() => {
    if (!pattern) return { matches: [], error: '' }
    try {
      const re = new RegExp(pattern, flags.join(''))
      const found: { value: string; index: number; length: number }[] = []
      let m: RegExpExecArray | null
      let guard = 0
      while ((m = re.exec(text)) !== null && guard < 500) {
        found.push({ value: m[0], index: m.index, length: m[0].length })
        if (!flags.includes('g')) break
        if (m[0] === '') re.lastIndex++
        guard++
      }
      return { matches: found, error: '' }
    } catch (e) {
      return { matches: [], error: e instanceof Error ? e.message : String(e) }
    }
  }, [pattern, flags, text])

  const highlighted = useMemo(() => {
    if (!matches.length) return text
    const parts: ReactNode[] = []
    let cursor = 0
    matches.forEach((m, i) => {
      if (m.index > cursor) parts.push(text.slice(cursor, m.index))
      parts.push(
        <mark key={i} className={styles.mark}>
          {m.value}
        </mark>,
      )
      cursor = m.index + m.length
    })
    if (cursor < text.length) parts.push(text.slice(cursor))
    return parts
  }, [matches, text])

  return (
    <ToolLayout title="正则表达式测试" description="输入正则即时查看匹配结果，支持常用 flags">
      <Panel
        title="正则表达式"
        action={
          <div className="row">
            {FLAGS.map((flag) => (
              <Button
                key={flag}
                variant={flags.includes(flag) ? 'primary' : 'ghost'}
                onClick={() => toggleFlag(flag)}
              >
                {flag}
              </Button>
            ))}
          </div>
        }
      >
        <div className="row" style={{ alignItems: 'stretch' }}>
          <span className={styles.slash}>/</span>
          <input
            className={styles.regexInput}
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="输入正则表达式…"
            spellCheck={false}
          />
          <span className={styles.slash}>/{flags.join('')}</span>
        </div>
        {error && <div style={{ marginTop: 8, color: 'var(--danger)', fontSize: 12 }}>✗ {error}</div>}
      </Panel>

      <Panel title="测试文本">
        <TextBox value={text} onChange={setText} placeholder="输入要匹配的文本…" rows={5} />
      </Panel>

      <Panel title={`匹配结果 · ${matches.length} 处`}>
        <div className={styles.preview}>{highlighted}</div>
        {matches.length > 0 && (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>#</th>
                <th>匹配内容</th>
                <th>位置</th>
                <th>长度</th>
              </tr>
            </thead>
            <tbody>
              {matches.slice(0, 50).map((m, i) => (
                <tr key={i}>
                  <td className="faint">{i + 1}</td>
                  <td className="mono">{m.value || '(空)'}</td>
                  <td className="mono">{m.index}</td>
                  <td className="mono">{m.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </ToolLayout>
  )
}
