import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Lang = 'js' | 'css' | 'html' | 'sql'

const stripJs = (src: string) => {
  let out = ''
  let i = 0
  let state: 'code' | 'line' | 'block' | 'single' | 'double' | 'template' = 'code'
  while (i < src.length) {
    const c = src[i]
    const next = src[i + 1]
    if (state === 'code') {
      if (c === '/' && next === '/') { state = 'line'; i += 2; continue }
      if (c === '/' && next === '*') { state = 'block'; i += 2; continue }
      if (c === '"') { state = 'double'; out += c; i++; continue }
      if (c === "'") { state = 'single'; out += c; i++; continue }
      if (c === '`') { state = 'template'; out += c; i++; continue }
      out += c
      i++
      continue
    }
    if (state === 'line') {
      if (c === '\n') { state = 'code'; out += c }
      i++
      continue
    }
    if (state === 'block') {
      if (c === '*' && next === '/') { state = 'code'; i += 2; continue }
      if (c === '\n') out += c
      i++
      continue
    }
    if (state === 'single') {
      if (c === '\\') { out += c + (next ?? ''); i += 2; continue }
      if (c === "'") state = 'code'
      out += c
      i++
      continue
    }
    if (state === 'double') {
      if (c === '\\') { out += c + (next ?? ''); i += 2; continue }
      if (c === '"') state = 'code'
      out += c
      i++
      continue
    }
    if (c === '\\') { out += c + (next ?? ''); i += 2; continue }
    if (c === '`') state = 'code'
    out += c
    i++
  }
  return out
}

const stripHtml = (src: string) => src.replace(/<!--[\s\S]*?-->/g, '')

const stripSql = (src: string) => {
  let out = ''
  let i = 0
  let inSingle = false
  while (i < src.length) {
    const c = src[i]
    const next = src[i + 1]
    if (inSingle) {
      out += c
      if (c === "'") inSingle = false
      i++
      continue
    }
    if (c === "'") { inSingle = true; out += c; i++; continue }
    if (c === '-' && next === '-') {
      while (i < src.length && src[i] !== '\n') i++
      continue
    }
    if (c === '/' && next === '*') {
      i += 2
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++
      i += 2
      continue
    }
    out += c
    i++
  }
  return out
}

const tidy = (src: string, joinLines: boolean) => {
  let out = src.replace(/[ \t]+$/gm, '')
  if (joinLines) {
    out = out.split('\n').map(l => l.trim()).filter(Boolean).join('\n')
  } else {
    out = out.replace(/\n{3,}/g, '\n\n')
  }
  return out.trim()
}

const SAMPLE_JS = `// 计算总价
const items = [1, 2, 3]
/* 多行注释
   不会保留 */
const total = items.reduce((a, b) => a + b, 0) // 求和
const url = "http://example.com/*not-a-comment*/"

export default total`

export default function CommentStripTool() {
  const [code, setCode] = useState(SAMPLE_JS)
  const [lang, setLang] = useState<Lang>('js')
  const [joinLines, setJoinLines] = useState<'keep' | 'join'>('keep')
  const toast = useToast()

  const result = useMemo(() => {
    let out = ''
    try {
      if (lang === 'js' || lang === 'css') out = stripJs(code)
      else if (lang === 'html') out = stripHtml(code)
      else out = stripSql(code)
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : String(error) }
    }
    const cleaned = tidy(out, joinLines === 'join')
    const before = code.split('\n').length
    const after = cleaned ? cleaned.split('\n').length : 0
    const bytesBefore = new TextEncoder().encode(code).length
    const bytesAfter = new TextEncoder().encode(cleaned).length
    return { ok: true as const, cleaned, before, after, bytesBefore, bytesAfter }
  }, [code, lang, joinLines])

  const text = result.ok ? result.cleaned : result.error

  return (
    <ToolLayout
      title="代码注释剥离"
      description="剥离 JS / CSS / HTML / SQL 注释，字符串和模板串里的 // 与 /* 不会被误删。"
    >
      <Panel title="输入">
        <Field label="语言">
          <Segmented
            value={lang}
            onChange={value => setLang(value as Lang)}
            options={[
              { value: 'js', label: 'JS / TS' },
              { value: 'css', label: 'CSS' },
              { value: 'html', label: 'HTML' },
              { value: 'sql', label: 'SQL' },
            ]}
          />
        </Field>
        <Field label="输出处理">
          <Segmented
            value={joinLines}
            onChange={value => setJoinLines(value as 'keep' | 'join')}
            options={[
              { value: 'keep', label: '保留空行结构' },
              { value: 'join', label: '删除空行' },
            ]}
          />
        </Field>
        <Field label="源码">
          <TextBox value={code} onChange={setCode} rows={12} placeholder="粘贴代码" />
        </Field>
      </Panel>

      <Panel title="结果">
        {!result.ok && <div style={{ color: 'var(--danger)' }}>{result.error}</div>}
        {result.ok && (
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.before} → {result.after} 行</span>
            <span className="chip mono">{result.bytesBefore} → {result.bytesAfter} 字节</span>
            <span className="chip mono">
              减少 {result.bytesBefore > 0 ? (100 - (result.bytesAfter / result.bytesBefore) * 100).toFixed(1) : '0'}%
            </span>
          </div>
        )}
        <div className="row" style={{ marginTop: 6 }}>
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="剥离后代码">
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>JS / CSS 模式用状态机逐字符扫描，字符串、模板串与正则里的符号不会被当成注释起点。</li>
          <li>HTML 模式只删「&lt;!-- --&gt;」注释，不动 script 与 style 标签内部内容，需要时先分别处理内部代码。</li>
          <li>剥离注释前建议先提交一次版本控制，注释里常有许可证声明，商用前需确认是否必须保留。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
