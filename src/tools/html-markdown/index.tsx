import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const inline = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replace(/\s+/g, ' ')
  if (!(node instanceof HTMLElement)) return ''
  const tag = node.tagName.toLowerCase()
  const inner = [...node.childNodes].map(inline).join('')
  switch (tag) {
    case 'strong':
    case 'b':
      return inner.trim() ? `**${inner.trim()}**` : ''
    case 'em':
    case 'i':
      return inner.trim() ? `*${inner.trim()}*` : ''
    case 'del':
    case 's':
      return inner.trim() ? `~~${inner.trim()}~~` : ''
    case 'code':
      return inner.trim() ? `\`${inner.trim()}\`` : ''
    case 'a': {
      const href = node.getAttribute('href') ?? ''
      return inner.trim() ? `[${inner.trim()}](${href})` : href
    }
    case 'img': {
      const src = node.getAttribute('src') ?? ''
      const alt = node.getAttribute('alt') ?? ''
      return `![${alt}](${src})`
    }
    case 'br':
      return '  \n'
    case 'span':
    case 'small':
    case 'mark':
    case 'u':
      return inner
    default:
      return inner
  }
}

const tableToMarkdown = (table: HTMLTableElement): string => {
  const rows = [...table.querySelectorAll('tr')].map((row) => [...row.querySelectorAll('th,td')].map((cell) => inline(cell).trim() || ' '))
  if (rows.length === 0) return ''
  const width = Math.max(...rows.map((row) => row.length))
  const padded = rows.map((row) => [...row, ...new Array(Math.max(0, width - row.length)).fill(' ')])
  const head = padded[0]
  const lines = [`| ${head.join(' | ')} |`, `| ${new Array(width).fill('---').join(' | ')} |`]
  for (const row of padded.slice(1)) lines.push(`| ${row.join(' | ')} |`)
  return lines.join('\n')
}

const block = (node: Node, depth = 0): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
    return text
  }
  if (!(node instanceof HTMLElement)) return ''
  const tag = node.tagName.toLowerCase()
  const children = [...node.childNodes]
  if (/^h[1-6]$/.test(tag)) return `${'#'.repeat(Number(tag[1]))} ${inline(node).trim()}\n\n`
  if (tag === 'p') return `${inline(node).trim()}\n\n`
  if (tag === 'hr') return '---\n\n'
  if (tag === 'br') return '  \n'
  if (tag === 'pre') {
    const code = (node.textContent ?? '').replace(/\n+$/, '')
    const language = node.querySelector('code')?.className.replace(/^language-/, '') ?? ''
    return `\`\`\`${language}\n${code}\n\`\`\`\n\n`
  }
  if (tag === 'blockquote') {
    const body = children.map((child) => block(child, depth)).join('').trim()
    return `${body
      .split('\n')
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n')}\n\n`
  }
  if (tag === 'ul' || tag === 'ol') {
    const items = [...node.children].filter((child) => child.tagName.toLowerCase() === 'li')
    const lines = items.map((item, index) => {
      const content = [...item.childNodes]
        .map((child) => (child instanceof HTMLElement && ['ul', 'ol'].includes(child.tagName.toLowerCase()) ? '' : inline(child)))
        .join('')
        .replace(/\s+/g, ' ')
        .trim()
      const bullet = tag === 'ol' ? `${index + 1}.` : '-'
      const nested = [...item.children]
        .filter((child) => ['ul', 'ol'].includes(child.tagName.toLowerCase()))
        .map((child) => block(child, depth + 1))
        .join('')
        .trim()
      const indent = '  '.repeat(depth)
      const head = `${indent}${bullet} ${content}`
      return nested ? `${head}\n${nested}` : head
    })
    return `${lines.join('\n')}\n\n`
  }
  if (tag === 'table') return `${tableToMarkdown(node as HTMLTableElement)}\n\n`
  if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'body' || tag === 'main' || tag === 'figure') {
    return `${children.map((child) => block(child, depth)).join('').trim()}\n\n`
  }
  return inline(node)
}

const convert = (html: string): string => {
  const document = new DOMParser().parseFromString(html, 'text/html')
  return [...document.body.childNodes]
    .map((node) => block(node))
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const SAMPLE = `<h2>工具箱说明</h2>
<p>这是一个<strong>纯前端</strong>的工具站，所有计算在<em>本地</em>完成。</p>
<ul>
  <li>不联网、不上传</li>
  <li>支持 <code>Markdown</code> 排版</li>
</ul>
<blockquote><p>数据不出本机。</p></blockquote>
<pre><code class="language-js">const a = 1;
console.log(a);</code></pre>
<table>
  <tr><th>工具</th><th>数量</th></tr>
  <tr><td>编码</td><td>11</td></tr>
</table>
<p>详见 <a href="https://example.com">示例链接</a>。</p>`

export default function HtmlMarkdownTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const toast = useToast()
  const output = useMemo(() => {
    try {
      return { text: convert(raw), error: '' }
    } catch (err) {
      return { text: '', error: err instanceof Error ? err.message : '转换失败' }
    }
  }, [raw])

  return (
    <ToolLayout title="HTML 转 Markdown" description="粘一段 HTML 源码，转成干净的 Markdown；标题、列表、表格、代码块都能对应上">
      <Panel
        title="HTML 源码"
        action={
          <Button variant="ghost" onClick={() => copyText(output.text).then((ok) => toast(ok ? '已复制 Markdown' : '复制失败', ok ? 'success' : 'error'))}>
            复制 Markdown
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={10} placeholder="<h1>标题</h1>" />
      </Panel>

      <Panel title="Markdown">
        {output.error ? (
          <p className="faint" style={{ margin: 0 }}>{output.error}</p>
        ) : (
          <ResultBox value={output.text} rows={14} />
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          用浏览器自带的 DOMParser 解析，不引入解析库；内联样式、script、注释会被丢弃，表格统一转成管道表。
        </p>
      </Panel>
    </ToolLayout>
  )
}
