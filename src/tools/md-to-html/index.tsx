import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Flavor = 'fragment' | 'page'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const inline = (s: string) => {
  let out = esc(s)
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>')
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
  return out
}

export default function MdToHtmlTool() {
  const [md, setMd] = useState(`# 标题一

普通段落，支持 **加粗**、*斜体*、\`行内代码\` 与 [链接](https://example.com)。

## 列表

- 第一项
- 第二项
  - 嵌套项

1. 有序一
2. 有序二

> 引用文字

\`\`\`js
const a = 1
\`\`\`

| 列 A | 列 B |
| --- | --- |
| 1 | 2 |`)
  const [flavor, setFlavor] = useState<Flavor>('fragment')
  const toast = useToast()

  const result = useMemo(() => {
    const lines = md.replace(/\r\n/g, '\n').split('\n')
    const html: string[] = []
    let i = 0
    let inCode = false
    let codeBuf: string[] = []
    let listType: 'ul' | 'ol' | null = null
    let tableBuf: string[] = []

    const closeList = () => {
      if (listType) {
        html.push(`</${listType}>`)
        listType = null
      }
    }
    const flushTable = () => {
      if (tableBuf.length === 0) return
      const rows = tableBuf.filter(r => !/^\|[\s:|-]+\|$/.test(r.trim())).map(r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
      if (rows.length > 0) {
        html.push('<table>')
        html.push('<thead><tr>' + rows[0].map(c => `<th>${inline(c)}</th>`).join('') + '</tr></thead>')
        if (rows.length > 1) {
          html.push('<tbody>')
          for (const r of rows.slice(1)) html.push('<tr>' + r.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>')
          html.push('</tbody>')
        }
        html.push('</table>')
      }
      tableBuf = []
    }

    for (; i < lines.length; i++) {
      const line = lines[i]
      if (/^```/.test(line.trim())) {
        if (inCode) {
          html.push(`<pre><code>${esc(codeBuf.join('\n'))}</code></pre>`)
          codeBuf = []
          inCode = false
        } else {
          closeList()
          flushTable()
          inCode = true
        }
        continue
      }
      if (inCode) {
        codeBuf.push(line)
        continue
      }
      if (/^\s*\|.*\|/.test(line)) {
        closeList()
        tableBuf.push(line)
        continue
      }
      flushTable()
      const t = line.trim()
      if (t === '') {
        closeList()
        continue
      }
      const heading = /^(#{1,6})\s+(.*)$/.exec(t)
      if (heading) {
        closeList()
        const lvl = heading[1].length
        html.push(`<h${lvl}>${inline(heading[2])}</h${lvl}>`)
        continue
      }
      if (/^>\s?/.test(t)) {
        closeList()
        html.push(`<blockquote>${inline(t.replace(/^>\s?/, ''))}</blockquote>`)
        continue
      }
      const ul = /^[-*+]\s+(.*)$/.exec(t)
      if (ul) {
        if (listType !== 'ul') {
          closeList()
          html.push('<ul>')
          listType = 'ul'
        }
        html.push(`<li>${inline(ul[1])}</li>`)
        continue
      }
      const ol = /^\d+[.)]\s+(.*)$/.exec(t)
      if (ol) {
        if (listType !== 'ol') {
          closeList()
          html.push('<ol>')
          listType = 'ol'
        }
        html.push(`<li>${inline(ol[1])}</li>`)
        continue
      }
      if (/^(---|\*\*\*|___)$/.test(t)) {
        closeList()
        html.push('<hr />')
        continue
      }
      closeList()
      html.push(`<p>${inline(t)}</p>`)
    }
    if (inCode && codeBuf.length) html.push(`<pre><code>${esc(codeBuf.join('\n'))}</code></pre>`)
    flushTable()
    closeList()
    const fragment = html.join('\n')
    const output = flavor === 'page'
      ? `<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>文档</title>\n<style>\nbody{max-width:760px;margin:40px auto;padding:0 16px;font:16px/1.7 system-ui,sans-serif;color:#222}\ncode{background:#f4f4f5;padding:2px 5px;border-radius:4px}\npre{background:#f4f4f5;padding:12px;overflow:auto;border-radius:6px}\ntable{border-collapse:collapse}\nth,td{border:1px solid #ddd;padding:6px 10px}\nblockquote{border-left:3px solid #ddd;margin:0;padding-left:12px;color:#666}\n</style>\n</head>\n<body>\n${fragment}\n</body>\n</html>`
      : fragment
    return { ok: true as const, output, blocks: html.length }
  }, [md, flavor])

  return (
    <ToolLayout
      title="Markdown 转 HTML"
      description="把标题、列表、引用、代码块、表格、行内样式等基础 Markdown 语法转成 HTML 片段或整页。"
    >
      <Panel title="输出">
        <Field label="输出形态">
          <Segmented
            value={flavor}
            onChange={value => setFlavor(value as Flavor)}
            options={[
              { value: 'fragment', label: 'HTML 片段' },
              { value: 'page', label: '完整页面' },
            ]}
          />
        </Field>
        <Field label="Markdown">
          <TextBox value={md} onChange={setMd} rows={12} placeholder="# 标题" />
        </Field>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{result.blocks} 个块级元素</span>
          <span className="chip mono">{result.output.length} 字符输出</span>
        </div>
      </Panel>

      <Panel
        title="HTML 结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.output} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>所有文本先做 HTML 转义再套标签，粘进来的原始标签不会生效，避免 XSS。</li>
          <li>支持 # 1–6 级标题、有序 / 无序列表、引用、代码块、表格、分隔线与行内加粗斜体删除线链接。</li>
          <li>完整页面模式自带一套简洁的阅读样式，可直接存成 .html 打开预览。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
