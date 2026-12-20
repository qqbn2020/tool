import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Align = 'default' | 'left' | 'center' | 'right'

const ALIGN_MARK: Record<Align, string> = { default: '---', left: ':---', center: ':---:', right: '---:' }

const parseRow = (line: string) => {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  return s.split('|').map(c => c.trim())
}

const isDivider = (line: string) => /^\|?[\s:-]+\|[\s:|-]*$/.test(line.trim()) && line.includes('-')

export default function MarkdownTableFormatTool() {
  const [source, setSource] = useState(`| 工具 | 分类 | 数量 |
| --- | --- | --- |
| 文本统计 | 文本 | 8 |
| JSON 格式化 | 开发 | 12 |
| Base64 编解码 | 编码 | 5 |`)
  const [align, setAlign] = useState<Align>('default')
  const toast = useToast()

  const result = useMemo(() => {
    const lines = source.split('\n').filter(l => l.trim() !== '')
    if (lines.length === 0) return { ok: false as const, error: '请输入 Markdown 表格' }
    const rows = lines.map(parseRow)
    const hasDivider = lines.length > 1 && isDivider(lines[1])
    const header = rows[0]
    const body = hasDivider ? rows.slice(2) : rows.slice(1)
    const cols = Math.max(...rows.map(r => r.length))
    const width = (s: string) => Array.from(s).reduce((sum, ch) => sum + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 2 : 1), 0)
    const widths = Array.from({ length: cols }, (_, i) =>
      Math.max(3, ...rows.map(r => width(r[i] ?? ''))),
    )
    const pad = (s: string, w: number) => s + ' '.repeat(Math.max(0, w - width(s)))
    const buildRow = (cells: string[]) => {
      const padded = Array.from({ length: cols }, (_, i) => pad(cells[i] ?? '', widths[i]))
      return `| ${padded.join(' | ')} |`
    }
    const out: string[] = []
    out.push(buildRow(header))
    out.push(`| ${widths.map(w => (align === 'default' ? '-'.repeat(Math.max(3, w)) : ALIGN_MARK[align].padEnd(Math.max(3, w), '-'))).join(' | ')} |`)
    for (const r of body) out.push(buildRow(r))
    const table = out.join('\n')
    return { ok: true as const, table, cols, rows: rows.length, bodyRows: body.length, widths }
  }, [source, align])

  const text = result.ok ? result.table : result.error

  return (
    <ToolLayout
      title="Markdown 表格对齐"
      description="把散乱的 Markdown 表格重新按列宽补齐，规范分隔行与对齐方式，中文字符按双宽计算。"
    >
      <Panel title="输入">
        <Field label="对齐方式">
          <Segmented
            value={align}
            onChange={value => setAlign(value as Align)}
            options={[
              { value: 'default', label: '默认' },
              { value: 'left', label: '左对齐' },
              { value: 'center', label: '居中' },
              { value: 'right', label: '右对齐' },
            ]}
          />
        </Field>
        <Field label="表格">
          <TextBox value={source} onChange={setSource} rows={8} placeholder="| 列1 | 列2 |" />
        </Field>
      </Panel>

      {result.ok && (
        <Panel title="概览">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.cols} 列</span>
            <span className="chip mono">{result.bodyRows} 行数据</span>
            <span className="chip mono">列宽 {result.widths.join(' / ')}</span>
          </div>
        </Panel>
      )}

      <Panel
        title="格式化结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>列宽按「中日韩字符算 2、其余算 1」计算，补空格后源码里各列才能真正上下对齐。</li>
          <li>分隔行 `:---` 左对齐、`:---:` 居中、`---:` 右对齐，缺省为默认对齐。</li>
          <li>单元格里的 `|` 需要写成 `\\|` 转义，本工具按未转义竖线切分，含竖线的内容请先转义。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
