import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `名称,数量,备注
苹果,12,新鲜
香蕉,3,
牛奶,1,冷藏`

export default function TextColumnAlignTool() {
  const [text, setText] = useState(SAMPLE)
  const [delimiter, setDelimiter] = useState(',')
  const [format, setFormat] = useState<'space' | 'markdown' | 'pad'>('space')
  const [hasHeader, setHasHeader] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const rows = useMemo(
    () =>
      text
        .split('\n')
        .filter(line => line.trim() !== '')
        .map(line => line.split(delimiter === '\\t' ? '\t' : delimiter).map(cell => cell.trim())),
    [text, delimiter],
  )

  const columnCount = rows.reduce((max, row) => Math.max(max, row.length), 0)

  const widths = useMemo(() => {
    const result: number[] = []
    for (let i = 0; i < columnCount; i++) {
      result.push(rows.reduce((max, row) => Math.max(max, [...(row[i] ?? '')].length), 0))
    }
    return result
  }, [rows, columnCount])

  const output = useMemo(() => {
    if (rows.length === 0) return '没有可对齐的内容'
    const padCell = (cell: string, index: number) => {
      const width = widths[index] ?? 0
      const length = [...cell].length
      return cell + ' '.repeat(Math.max(0, width - length))
    }
    if (format === 'markdown') {
      const lines: string[] = []
      rows.forEach((row, rowIndex) => {
        lines.push('| ' + Array.from({ length: columnCount }).map((_, i) => (row[i] ?? '') || ' ').join(' | ') + ' |')
        if (rowIndex === 0) {
          lines.push('| ' + widths.map(width => '-'.repeat(Math.max(3, width))).join(' | ') + ' |')
        }
      })
      return lines.join('\n')
    }
    if (format === 'pad') {
      // 右侧补空格到等宽且保留行尾空格，适合需要固定列宽的日志或 diff 对照
      return rows
        .map(row => Array.from({ length: columnCount }).map((_, index) => padCell(row[index] ?? '', index)).join('  '))
        .join('\n')
    }
    return rows
      .map(row => Array.from({ length: columnCount }).map((_, index) => padCell(row[index] ?? '', index)).join('  ').trimEnd())
      .join('\n')
  }, [rows, widths, columnCount, format])

  const summary = useMemo(() => {
    if (rows.length === 0) return '无数据'
    const uneven = rows.filter(row => row.length !== columnCount).length
    return `${rows.length} 行 × ${columnCount} 列${uneven > 0 ? `（${uneven} 行列数不齐，已补空）` : ''}${hasHeader === 'on' ? '，首行按表头处理' : ''}`
  }, [rows, columnCount, hasHeader])

  return (
    <ToolLayout
      title="文本列对齐"
      description="把逗号、制表符或竖线分隔的文本切列后补空格对齐，输出等宽表格或 Markdown 表格，适合整理日志、清单与聊天记录。"
    >
      <Panel title="原文">
        <TextBox value={text} onChange={setText} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>{summary}</div>
      </Panel>

      <Panel title="选项">
        <div className="grid2">
          <Field label="分隔符" hint="写 \\t 表示制表符">
            <Input value={delimiter} onChange={setDelimiter} placeholder="," ariaLabel="分隔符" />
          </Field>
          <Field label="输出格式">
            <Segmented
              value={format}
              onChange={value => setFormat(value as 'space' | 'markdown' | 'pad')}
              options={[
                { value: 'space', label: '等宽空格' },
                { value: 'markdown', label: 'Markdown' },
                { value: 'pad', label: '右补空格' },
              ]}
            />
          </Field>
          <Field label="首行表头">
            <Segmented
              value={hasHeader}
              onChange={value => setHasHeader(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '是表头' },
                { value: 'off', label: '普通行' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="对齐结果"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>列宽按中文字符数算，但中文在等宽字体里通常占两格，纯文本终端里可能仍然错位；Markdown 输出不受影响。</li>
          <li>列数不齐时自动补空单元格，不会丢数据。</li>
          <li>从聊天记录或图片 OCR 复制来的文本常有全角逗号，先换成半角再对齐。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
