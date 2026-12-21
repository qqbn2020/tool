import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { useToast } from '../../shared/components/Toast'

function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') { field += '"'; i++ }
      else inQuotes = !inQuotes
    } else if (ch === delimiter && !inQuotes) {
      row.push(field); field = ''
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      rows.push(row); row = []
    } else {
      field += ch
    }
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((cell) => cell !== ''))
}

export default function ExcelGenTool() {
  const [input, setInput] = useState('')
  const [delimiter, setDelimiter] = useState(',')
  const [sheetName, setSheetName] = useState('Sheet1')
  const [header, setHeader] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const generate = async () => {
    if (!input.trim()) {
      setError('请输入表格数据')
      return
    }
    setBusy(true)
    setError('')
    try {
      const rows = parseDelimited(input, delimiter)
      if (rows.length === 0) throw new Error('没有有效的表格数据')
      const ExcelJS = (await import('exceljs')).default
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet(sheetName.trim() || 'Sheet1')
      const start = header ? 1 : 0
      rows.forEach((row, r) => {
        row.forEach((cell, c) => {
          sheet.getCell(r + start + 1, c + 1).value = cell
        })
      })
      if (header) {
        sheet.getRow(1).font = { bold: true }
      }
      const buffer = await workbook.xlsx.writeBuffer()
      downloadBlob(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'table.xlsx')
      toast(`已生成 ${rows.length} 行的 Excel`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="表格生成 Excel" description="把 CSV / TSV 文本生成 .xlsx 工作簿，支持引号转义、首行表头与自定义工作表名。使用 exceljs 在本地生成，数据不上传">
      <Panel title="表格数据">
        <TextBox value={input} onChange={setInput} rows={12} placeholder={'姓名,年龄,城市\n张三,28,北京\n李四,32,上海'} />
        <div className="row" style={{ gap: 12, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Field label="分隔符" inline>
            <select
              value={delimiter}
              onChange={(e) => setDelimiter(e.target.value)}
              aria-label="分隔符"
              style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
            >
              <option value=",">逗号 (CSV)</option>
              <option value="\t">制表符 (TSV)</option>
              <option value=";">分号</option>
            </select>
          </Field>
          <Field label="工作表名" inline>
            <Input value={sheetName} onChange={setSheetName} placeholder="Sheet1" />
          </Field>
          <label className="row faint" style={{ gap: 6, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />
            首行为表头
          </label>
        </div>
        <div style={{ marginTop: 12 }}>
          <Button onClick={() => void generate()} disabled={busy || !input.trim()}>
            {busy ? '生成中…' : '生成并下载 .xlsx'}
          </Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>
    </ToolLayout>
  )
}
