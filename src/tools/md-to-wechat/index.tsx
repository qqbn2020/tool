import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { markdownToWechat } from './wechat'

const SAMPLE = `# 一个标题，看看排版

公众号编辑器会丢掉 <style>，所以这里的样式全部内联。**加粗**、*斜体*、~~删除线~~、==高亮==、\`inline code\` 都能带上。

## 小标题

> 引用块用来放金句或者原文摘录，
> 多行也没问题。

- 列表第一项
- 列表第二项，带 [一个链接](https://example.com)
- 列表第三项

1. 有序第一项
2. 有序第二项

| 方案 | 成本 | 适用场景 |
| --- | --- | --- |
| 静态站 | 低 | 内容为主 |
| 服务端渲染 | 中 | 需要登录 |
| 前后端分离 | 高 | 交互复杂 |

\`\`\`php
<?php
echo 'code block';
\`\`\`

---

最后一段普通文字，段落间距会按设置留白。`

export default function MdToWechatTool() {
  const [input, setInput] = useState(SAMPLE)
  const [theme, setTheme] = useState('classic')
  const [fontSize, setFontSize] = useState('16')
  const [lineHeight, setLineHeight] = useState('1.9')
  const [spacious, setSpacious] = useState('on')
  const [html, setHtml] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [error, setError] = useState('')
  const toast = useToast()

  const convert = () => {
    setError('')
    try {
      const size = Number(fontSize)
      const height = Number(lineHeight)
      if (!Number.isFinite(size) || size < 12 || size > 22) throw new Error('正文字号请填 12–22 之间的数字')
      if (!Number.isFinite(height) || height < 1.2 || height > 2.6) throw new Error('行高请填 1.2–2.6 之间的数字')
      const result = markdownToWechat(input, {
        theme: theme as 'classic' | 'minimal' | 'warm',
        fontSize: size,
        lineHeight: height,
        spacious: spacious === 'on',
      })
      setHtml(result.html)
      setWarnings(result.warnings)
      toast('已生成内联样式 HTML', 'success')
    } catch (err) {
      setHtml('')
      setWarnings([])
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  return (
    <ToolLayout title="Markdown 转公众号 HTML" description="样式全部内联，复制后直接粘进公众号编辑器，标题、表格、代码块都不会掉样式">
      <Panel title="Markdown">
        <TextBox value={input} onChange={setInput} rows={14} placeholder="粘贴 Markdown" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="配色">
            <Select
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'classic', label: '经典（墨绿强调）' },
                { value: 'minimal', label: '极简（黑白灰）' },
                { value: 'warm', label: '暖色（棕色系）' },
              ]}
            />
          </Field>
          <Field label="正文字号（px）">
            <Select
              value={fontSize}
              onChange={setFontSize}
              options={[
                { value: '15', label: '15' },
                { value: '16', label: '16（推荐）' },
                { value: '17', label: '17' },
                { value: '18', label: '18' },
              ]}
            />
          </Field>
          <Field label="行高">
            <Select
              value={lineHeight}
              onChange={setLineHeight}
              options={[
                { value: '1.7', label: '1.7（紧凑）' },
                { value: '1.9', label: '1.9（推荐）' },
                { value: '2.1', label: '2.1（宽松）' },
              ]}
            />
          </Field>
          <Field label="段落间距">
            <Select
              value={spacious}
              onChange={setSpacious}
              options={[
                { value: 'on', label: '宽松（22px）' },
                { value: 'off', label: '紧凑（14px）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={convert}>转换</Button>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
      </Panel>

      {html && (
        <Panel title="预览（公众号效果）">
          <div
            style={{ background: '#ffffff', padding: '20px 18px', borderRadius: 8, border: '1px solid var(--line)' }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </Panel>
      )}

      <Panel
        title="HTML 源码"
        action={
          <div className="row">
            <Button
              variant="ghost"
              disabled={!html}
              onClick={async () => {
                const ok = await copyText(html)
                toast(ok ? 'HTML 已复制，粘到公众号即可' : '复制失败，请手动全选', ok ? 'success' : 'error')
              }}
            >
              复制 HTML
            </Button>
            <Button
              variant="ghost"
              disabled={!html}
              onClick={() => {
                downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), 'wechat-article.html')
                toast('已导出 .html', 'success')
              }}
            >
              下载 .html
            </Button>
          </div>
        }
      >
        <ResultBox value={html} rows={16} placeholder="点「转换」后显示" />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>生成的标签只有 <span className="mono">section / p / h1-h6 / strong / em / span / a / img / ul / ol / li / blockquote / pre / code / table / div</span>，样式全在 style 属性里，公众号不会剥掉。</li>
          <li>支持标题、段落、粗体斜体删除线、<span className="mono">==高亮==</span>、行内代码、代码块（带语言标签）、引用、有序无序列表、表格、分隔线、图片与链接。</li>
          <li>链接只放行 http/https/mailto，图片只放行 http/https 与 data:image，其余会退化成文字并提示。</li>
          <li>不支持嵌套列表、脚注、任务列表、HTML 内嵌块；粘贴前请先把 Markdown 里的原始 HTML 去掉（会被转义成文本）。</li>
          <li>粘贴到公众号后如个别样式被吃掉，通常是编辑器自身的 normalize，建议整段选中后再粘一次。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
