import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Hit {
  index: number
  line: number
  column: number
  before: string
  match: string
  after: string
}

const findAll = (haystack: string, needle: string, caseSensitive: boolean, limit = 200): Hit[] => {
  if (!needle) return []
  const h = caseSensitive ? haystack : haystack.toLowerCase()
  const n = caseSensitive ? needle : needle.toLowerCase()
  const hits: Hit[] = []
  let from = 0
  while (hits.length < limit) {
    const idx = h.indexOf(n, from)
    if (idx < 0) break
    const beforeText = haystack.slice(0, idx)
    const line = beforeText.split('\n').length
    const column = idx - beforeText.lastIndexOf('\n')
    hits.push({
      index: idx,
      line,
      column,
      before: haystack.slice(Math.max(0, idx - 24), idx),
      match: haystack.slice(idx, idx + needle.length),
      after: haystack.slice(idx + needle.length, idx + needle.length + 24),
    })
    from = idx + Math.max(1, n.length)
  }
  return hits
}

export default function TextLocatorTool() {
  const [text, setText] = useState('第一行内容\n第二行里有 关键词 出现\n第三行\n关键词 再次出现，这里是第三个位置\n最后一行')
  const [needle, setNeedle] = useState('关键词')
  const toast = useToast()

  const hits = useMemo(() => findAll(text, needle, true), [text, needle])
  const hitsCI = useMemo(() => findAll(text, needle, false), [text, needle])

  const text2 = useMemo(() => {
    if (!needle) return '请输入要查找的片段'
    if (!hits.length) return `未找到「${needle}」`
    const lines: string[] = []
    lines.push(`在 ${text.length} 个字符中找到 ${hits.length} 处「${needle}」`)
    const lineCount = text.split('\n').length
    lines.push(`全文共 ${lineCount} 行`)
    lines.push('')
    for (const h of hits) {
      lines.push(`位置 ${h.index}\t第 ${h.line} 行 第 ${h.column} 列`)
      lines.push(`  …${h.before}[${h.match}]${h.after}…`)
    }
    return lines.join('\n')
  }, [hits, needle, text])

  return (
    <ToolLayout title="行列定位查询" description="查找片段在全文中的行号、列号与字符偏移，并显示上下文。">
      <Panel title="查找">
        <Field label="要查找的片段" hint="区分大小写，空字符串不查找">
          <input
            value={needle}
            onChange={e => setNeedle(e.target.value)}
            placeholder="输入关键词或句子"
            aria-label="查找片段"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
          />
        </Field>
      </Panel>

      <Panel title="全文">
        <TextBox value={text} onChange={setText} rows={12} />
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className={hits.length ? 'chip chip-ok mono' : 'chip mono'}>{hits.length} 处命中</span>
          <span className="chip mono">{text.length} 字符</span>
          <span className="chip mono">{text.split('\n').length} 行</span>
          {hitsCI.length !== hits.length && <span className="chip mono">忽略大小写时 {hitsCI.length} 处</span>}
        </div>
      </Panel>

      {hits.length > 0 && (
        <Panel title="命中位置">
          <table className="data-table">
            <thead><tr><th>#</th><th>字符偏移</th><th>行</th><th>列</th><th>上下文</th></tr></thead>
            <tbody>
              {hits.map((h, i) => (
                <tr key={i}>
                  <td className="mono">{i + 1}</td>
                  <td className="mono">{h.index}</td>
                  <td className="mono">{h.line}</td>
                  <td className="mono">{h.column}</td>
                  <td className="mono faint">
                    {h.before}
                    <mark style={{ background: 'var(--warning-soft)', color: 'var(--text)' }}>{h.match}</mark>
                    {h.after}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text2)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text2} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>字符偏移从 0 开始，与大多数编程语言的下标一致；行号、列号从 1 开始方便人读。</li>
          <li>列号按字符计数，不按显示宽度，因此中文与英文都算 1 列。</li>
          <li>命中超过 200 处时只显示前 200 处，避免长文本卡顿。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
