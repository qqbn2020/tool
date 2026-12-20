import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `名称,分类,数量,备注
编码转换,编码,12,含 Base 系列
正则测试,开发,3,"支持多行, 含逗号"
UUID,开发,8,`

const splitLine = (line: string, delimiter: string): string[] => {
  if (delimiter === '\t') return line.split('\t')
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let index = 0; index < line.length; index++) {
    const char = line[index]
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        current += char
      }
      continue
    }
    if (char === '"') {
      quoted = true
      continue
    }
    if (char === delimiter) {
      cells.push(current)
      current = ''
      continue
    }
    current += char
  }
  cells.push(current)
  return cells
}

const htmlEscape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default function TableConvertTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [format, setFormat] = useState<'markdown' | 'html' | 'json'>('markdown')
  const [delimiter, setDelimiter] = useState<'auto' | ',' | '\t' | ';'>('auto')
  const toast = useToast()

  const out = useMemo(() => {
    const lines = raw.split(/\r?\n/).filter((line) => line.trim() !== '')
    if (lines.length === 0) return { error: '没有内容', value: '', rows: 0, cols: 0 }
    let sep = delimiter
    if (sep === 'auto') {
      const first = lines[0]
      sep = first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ','
    }
    const grid = lines.map((line) => splitLine(line, sep as string))
    const width = Math.max(...grid.map((row) => row.length))
    const padded = grid.map((row) => [...row, ...Array.from({ length: width - row.length }, () => '')])
    const header = padded[0]
    const body = padded.slice(1)
    if (format === 'markdown') {
      const line = (cells: string[]) => `| ${cells.map((cell) => cell.replace(/\|/g, '\\|').replace(/\n/g, ' ') || ' ').join(' | ')} |`
      const divider = `| ${header.map(() => '---').join(' | ')} |`
      return { error: '', value: [line(header), divider, ...body.map(line)].join('\n'), rows: body.length, cols: width }
    }
    if (format === 'html') {
      const rowHtml = (tag: string, row: string[]) =>
        `    <tr>${row.map((cell) => `<${tag}>${htmlEscape(cell)}</${tag}>`).join('')}</tr>`
      const parts = ['<table>', '  <thead>', rowHtml('th', header), '  </thead>']
      if (body.length > 0) {
        parts.push('  <tbody>', ...body.map((row) => rowHtml('td', row)), '  </tbody>')
      }
      parts.push('</table>')
      return { error: '', value: parts.join('\n'), rows: body.length, cols: width }
    }
    const objects = body.map((row) => {
      const item: Record<string, string> = {}
      header.forEach((key, index) => {
        const name = key.trim() || `col${index + 1}`
        item[name] = row[index] ?? ''
      })
      return item
    })
    return { error: '', value: JSON.stringify(objects, null, 2), rows: body.length, cols: width }
  }, [raw, format, delimiter])

  return (
    <ToolLayout title="CSV 转 Markdown / HTML 表格" description="从 Excel 复制粘贴过来就能转，第一行当表头，含逗号的单元格用双引号包住">
      <Panel
        title="输入"
        action={
          <Segmented
            value={format}
            onChange={(value) => setFormat(value as 'markdown' | 'html' | 'json')}
            options={[
              { value: 'markdown', label: 'Markdown' },
              { value: 'html', label: 'HTML' },
              { value: 'json', label: 'JSON' },
            ]}
          />
        }
      >
        <Field label="表格内容" hint="支持 CSV 与 Excel 复制的 TSV（自动识别）">
          <TextBox value={raw} onChange={setRaw} rows={9} placeholder="名称,分类" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, alignItems: 'center' }}>
          <Segmented
            value={delimiter}
            onChange={(value) => setDelimiter(value as 'auto' | ',' | '\t' | ';')}
            options={[
              { value: 'auto', label: '自动' },
              { value: ',', label: '逗号' },
              { value: '\t', label: '制表符' },
              { value: ';', label: '分号' },
            ]}
          />
          <span className="faint mono">{out.rows} 行 × {out.cols} 列</span>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            disabled={!out.value}
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <ResultBox value={out.value} rows={14} />
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          列数不齐的行会自动补空单元格；导出 JSON 时表头作为键，重名表头会互相覆盖，建议先改名。
        </p>
      </Panel>
    </ToolLayout>
  )
}
