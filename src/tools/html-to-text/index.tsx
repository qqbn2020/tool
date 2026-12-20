import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `<h2>季度总结</h2>
<p>本季度共上线 <strong>14</strong> 个工具，详见 <a href="https://example.com/report">报告</a>。</p>
<ul><li>修复 32 个问题</li><li>新增 5 个渠道</li></ul>
<style>.x{color:red}</style>`

const BLOCK = new Set(['P', 'DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'BLOCKQUOTE', 'PRE', 'TABLE', 'TR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR'])

export default function HtmlToTextTool() {
  const [html, setHtml] = useState(SAMPLE)
  const [links, setLinks] = useState('keep')
  const [bullets, setBullets] = useState('keep')
  const toast = useToast()

  const out = useMemo(() => {
    const source = html.trim()
    if (!source) return { text: '', stats: { chars: 0, words: 0, lines: 0, links: 0 } }
    const doc = new DOMParser().parseFromString(source, 'text/html')
    doc.querySelectorAll('script, style, noscript, template').forEach((el) => el.remove())
    const chunks: string[] = []
    let linkCount = 0

    const walk = (node: Node) => {
      if (node.nodeType === 3) {
        chunks.push((node.textContent ?? '').replace(/\s+/g, ' '))
        return
      }
      if (node.nodeType !== 1) return
      const el = node as Element
      const tag = el.tagName
      if (tag === 'BR') {
        chunks.push('\n')
        return
      }
      if (tag === 'A' && links === 'keep') {
        const href = el.getAttribute('href') ?? ''
        const label = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
        if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
          linkCount += 1
          chunks.push(`${label} (${href})`)
          return
        }
      }
      if (tag === 'IMG') {
        const alt = el.getAttribute('alt')?.trim()
        if (alt) chunks.push(`[图片: ${alt}]`)
        return
      }
      if (tag === 'LI') {
        chunks.push('\n')
        if (bullets === 'keep') chunks.push('· ')
        el.childNodes.forEach(walk)
        chunks.push('\n')
        return
      }
      const block = BLOCK.has(tag)
      if (block) chunks.push('\n')
      el.childNodes.forEach(walk)
      if (block) chunks.push('\n')
    }

    doc.body.childNodes.forEach(walk)
    let text = chunks.join('')
    text = text
      .replace(/[ \t]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    const words = text.split(/\s+/).filter(Boolean).length
    return {
      text,
      stats: {
        chars: text.length,
        words,
        lines: text ? text.split('\n').length : 0,
        links: linkCount,
      },
    }
  }, [html, links, bullets])

  return (
    <ToolLayout title="HTML 转纯文本" description="复制网页源码后想去掉标签只留正文，连实体字符一起还原">
      <Panel title="HTML 源码">
        <TextBox value={html} onChange={setHtml} rows={9} placeholder="粘贴 HTML 片段或整页源码" mono />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap' }}>
          <Segmented
            value={links}
            onChange={(value) => setLinks(String(value))}
            options={[
              { value: 'keep', label: '链接保留地址' },
              { value: 'drop', label: '只留文字' },
            ]}
          />
          <Segmented
            value={bullets}
            onChange={(value) => setBullets(String(value))}
            options={[
              { value: 'keep', label: '列表加 ·' },
              { value: 'drop', label: '不加符号' },
            ]}
          />
        </div>
      </Panel>

      <Panel
        title="纯文本"
        action={<Button variant="ghost" disabled={!out.text} onClick={() => copyText(out.text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out.text} rows={14} placeholder="结果" />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 150 }}>字符 / 词 / 行</td>
              <td className="mono">{out.stats.chars} / {out.stats.words} / {out.stats.lines}</td>
            </tr>
            <tr>
              <td>提取到的链接</td>
              <td className="mono">{out.stats.links} 个</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="处理规则">
        <ResultBox
          rows={6}
          value={`· 删除 script / style / noscript / template，避免把 CSS 与 JS 混进正文
· span、b、i 等行内标签直接去掉，只留其中文字
· 段落、标题、div、表格行之间补空行（连续空行压缩为一个）
· <br> 保留换行，li 单独成行，img 取 alt 写成 [图片: alt]
· &nbsp; &amp; &#20013; 等实体自动还原成真实字符`}
        />
      </Panel>
    </ToolLayout>
  )
}
