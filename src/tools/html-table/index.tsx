import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { TextBox, Field, ResultBox, Select, Input } from '../../shared/components/Controls'

const SAMPLE = `产品,价格,库存,状态
机械键盘,399,12,在售
无线鼠标,129,40,在售
显示器,1099,3,缺货`

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function splitRows(text: string): string[][] {
  const source = text.replace(/\r\n?/g, '\n').trim()
  if (!source) return []
  const tabbed = source.includes('\t')
  return source
    .split('\n')
    .map((line) => (tabbed ? line.split('\t') : line.split(',')))
    .map((row) => row.map((cell) => cell.trim().replace(/^"|"$/g, '')))
}

export default function HtmlTableTool() {
  const [text, setText] = useState(SAMPLE)
  const [hasHeader, setHasHeader] = useState('yes')
  const [stripe, setStripe] = useState('yes')
  const [border, setBorder] = useState('#e5e7eb')
  const [accent, setAccent] = useState('#2563eb')
  const [align, setAlign] = useState('left')
  const [radius, setRadius] = useState('8')
  const [width, setWidth] = useState('100%')
  const [compact, setCompact] = useState('no')

  const rows = useMemo(() => splitRows(text), [text])

  const html = useMemo(() => {
    if (rows.length === 0) return '/* 粘贴 CSV 或 Tab 分隔的表格文本后生成 */'
    const header = hasHeader === 'yes' ? rows[0] : null
    const body = hasHeader === 'yes' ? rows.slice(1) : rows
    const columns = Math.max(...rows.map((row) => row.length))
    const pad = compact === 'yes' ? '7px 12px' : '11px 16px'
    const striping = stripe === 'yes' ? '#f9fafb' : 'transparent'
    const lines: string[] = [
      `<table style="width:${width};border-collapse:collapse;font-size:14px;line-height:1.6;border-radius:${radius}px;overflow:hidden;box-shadow:0 0 0 1px ${border};">`,
    ]
    if (header) {
      lines.push(`  <thead>
    <tr>
${header
  .concat(Array.from({ length: Math.max(0, columns - header.length) }, () => ''))
  .map(
    (cell) =>
      `      <th style="padding:${pad};text-align:${align};font-weight:600;background:${accent}14;color:${accent};border-bottom:1px solid ${border};">${escapeHtml(cell)}</th>`,
  )
  .join('\n')}
    </tr>
  </thead>`)
    }
    lines.push('  <tbody>')
    body.forEach((row, index) => {
      const cells = row.concat(Array.from({ length: Math.max(0, columns - row.length) }, () => ''))
      lines.push(`    <tr style="background:${index % 2 === 1 ? striping : 'transparent'};">
${cells
  .map(
    (cell) =>
      `      <td style="padding:${pad};text-align:${align};color:#374151;border-bottom:1px solid ${border};">${escapeHtml(cell)}</td>`,
  )
  .join('\n')}
    </tr>`)
    })
    lines.push('  </tbody>')
    lines.push('</table>')
    return lines.join('\n')
  }, [rows, hasHeader, stripe, border, accent, align, radius, width, compact])

  const preview = useMemo(() => {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;background:#fff}</style></head><body>${rows.length ? html : '<p style="color:#999">粘贴表格数据后预览</p>'}</body></html>`
  }, [html, rows.length])

  return (
    <ToolLayout
      title="HTML 表格生成"
      description="把 CSV / Excel 复制的内容直接变成带内联样式的表格 HTML，粘进邮件、公众号、文档都不跑版"
    >
      <Panel title="数据" action={<span className="chip">{rows.length} 行</span>}>
        <TextBox value={text} onChange={setText} rows={8} placeholder="产品,价格,库存" />
        <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
          从 Excel / 飞书表格直接复制粘贴即可（会用 Tab 自动识别），手动输入也可用英文逗号分隔。
        </div>
      </Panel>

      <Panel title="样式">
        <div className="grid2">
          <Field label="首行作为表头">
            <Select
              value={hasHeader}
              onChange={setHasHeader}
              options={[
                { value: 'yes', label: '是（用 th 渲染）' },
                { value: 'no', label: '否（全部为数据行）' },
              ]}
            />
          </Field>
          <Field label="斑马纹">
            <Select
              value={stripe}
              onChange={setStripe}
              options={[
                { value: 'yes', label: '开启' },
                { value: 'no', label: '关闭' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="强调色" hint="表头文字与浅底色由它派生">
            <Input value={accent} onChange={setAccent} placeholder="#2563eb" />
          </Field>
          <Field label="边框色">
            <Input value={border} onChange={setBorder} placeholder="#e5e7eb" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="对齐">
            <Select
              value={align}
              onChange={setAlign}
              options={[
                { value: 'left', label: '左对齐' },
                { value: 'center', label: '居中' },
                { value: 'right', label: '右对齐（数字）' },
              ]}
            />
          </Field>
          <Field label="紧凑模式">
            <Select
              value={compact}
              onChange={setCompact}
              options={[
                { value: 'no', label: '常规内边距' },
                { value: 'yes', label: '紧凑' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="表格宽度">
            <Select
              value={width}
              onChange={setWidth}
              options={[
                { value: '100%', label: '100%（自适应）' },
                { value: '720px', label: '720px' },
                { value: 'auto', label: 'auto（按内容）' },
              ]}
            />
          </Field>
          <Field label="圆角 (px)">
            <Input value={radius} onChange={setRadius} type="number" min={0} max={24} />
          </Field>
        </div>
      </Panel>

      <Panel title="效果预览">
        <iframe
          title="表格预览"
          srcDoc={preview}
          sandbox=""
          style={{ width: '100%', height: 300, border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: '#fff' }}
        />
      </Panel>

      <Panel title="HTML">
        <ResultBox value={html} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>全部使用内联样式：邮件客户端和公众号编辑器会过滤 `&lt;style&gt;` 标签，内联才稳妥。</li>
          <li>单元格里的 `&lt;` `&gt;` `&amp;` 已转义，直接粘贴不会破坏结构。</li>
          <li>行数不齐时会自动补空单元格，避免列错位。</li>
          <li>复制按钮拿到的就是纯 HTML 源码，粘到富文本编辑器时会按表格渲染。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
