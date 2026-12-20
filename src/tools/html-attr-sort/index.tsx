import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const PRIORITY = ['id', 'class', 'name', 'type', 'href', 'src', 'alt', 'title', 'value', 'placeholder', 'data-', 'aria-', 'role']

const rank = (name: string) => {
  const lower = name.toLowerCase()
  const idx = PRIORITY.findIndex(p => (p.endsWith('-') ? lower.startsWith(p) : lower === p))
  return idx < 0 ? 100 : idx
}

interface Attr {
  name: string
  value: string | null
}

const parseTag = (raw: string) => {
  const m = /^<\s*([a-zA-Z][\w:-]*)([\s\S]*?)(\/?)>$/.exec(raw.trim())
  if (!m) return null
  const tag = m[1]
  const body = m[2]
  const selfClose = m[3] === '/'
  const attrs: Attr[] = []
  const re = /([a-zA-Z_:@][\w:.-]*)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g
  let hit: RegExpExecArray | null
  while ((hit = re.exec(body))) {
    const name = hit[1]
    const rawValue = hit[2] ?? null
    const value = rawValue === null ? null : rawValue.replace(/^["']|["']$/g, '')
    attrs.push({ name, value })
  }
  return { tag, attrs, selfClose }
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

export default function HtmlAttrSortTool() {
  const [input, setInput] = useState('<div class="card"  id="main" data-role="panel"  title="Hello" class="card">content</div>\n<img width="64" alt="logo" height="64" src="logo.png">')
  const [mode, setMode] = useState<'sort' | 'alpha'>('sort')
  const [quoteStyle, setQuoteStyle] = useState<'double' | 'single'>('double')
  const [dropDup, setDropDup] = useState(true)
  const toast = useToast()

  const result = useMemo(() => {
    let sorted = 0
    let dup = 0
    let tags = 0
    const out = input.replace(/<[a-zA-Z][^>]*>/g, tag => {
      const parsed = parseTag(tag)
      if (!parsed) return tag
      tags++
      const seen = new Set<string>()
      const kept: Attr[] = []
      for (const a of parsed.attrs) {
        const key = a.name.toLowerCase()
        if (dropDup && seen.has(key)) {
          dup++
          continue
        }
        seen.add(key)
        kept.push(a)
      }
      const before = kept.map(a => a.name).join(',')
      const ordered = [...kept].sort((x, y) => {
        const d = mode === 'alpha' ? x.name.toLowerCase().localeCompare(y.name.toLowerCase()) : rank(x.name) - rank(y.name)
        if (d !== 0) return d
        return x.name.toLowerCase().localeCompare(y.name.toLowerCase())
      })
      if (ordered.map(a => a.name).join(',') !== before) sorted++
      const q = quoteStyle === 'double' ? '"' : "'"
      const attrText = ordered
        .map(a => {
          if (a.value === null) return a.name
          const escaped = a.value.replace(new RegExp(q, 'g'), q === '"' ? '&quot;' : '&#39;')
          return `${a.name}=${q}${escaped}${q}`
        })
        .join(' ')
      const selfClose = parsed.selfClose || VOID_TAGS.has(parsed.tag.toLowerCase())
      return `<${parsed.tag}${attrText ? ' ' + attrText : ''}${selfClose ? ' /' : ''}>`
    })
    return { out, sorted, dup, tags }
  }, [input, mode, quoteStyle, dropDup])

  return (
    <ToolLayout title="HTML 属性排序" description="把标签属性按常用优先级或字母排序，顺带去重、统一引号与自闭合写法。">
      <Panel title="排序方式">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'sort' | 'alpha')}
          options={[
            { value: 'sort', label: '按常用优先级' },
            { value: 'alpha', label: '按字母' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => setQuoteStyle(q => (q === 'double' ? 'single' : 'double'))}>
            引号：{quoteStyle === 'double' ? '双引号' : '单引号'}
          </Button>
          <Button variant={dropDup ? 'primary' : 'ghost'} onClick={() => setDropDup(v => !v)}>
            同名属性去重：{dropDup ? '开' : '关'}
          </Button>
        </div>
      </Panel>

      <Panel title="HTML 片段">
        <Field label="粘贴 HTML" hint="只处理起始标签，文本内容与结束标签原样保留">
          <TextBox value={input} onChange={setInput} rows={10} />
        </Field>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">{result.tags} 个标签</span>
          <span className="chip chip-ok mono">重排 {result.sorted} 个</span>
          <span className="chip mono">去重 {result.dup} 个</span>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.out)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.out} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>优先级顺序：id → class → name → type → href / src → alt / title → value / placeholder → data-* → aria-* → role，其余按字母。</li>
          <li>重复属性只保留第一个出现的值，避免 class 写两次导致样式丢失。</li>
          <li>img / input / br 等空元素会自动补成自闭合形式 `&lt;img ... /&gt;`。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
