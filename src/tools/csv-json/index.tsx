import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './csv-json.module.css'

type Mode = 'csv2json' | 'json2csv'

function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let index = 0

  while (index < text.length) {
    const char = text[index]
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"'
          index += 2
          continue
        }
        inQuotes = false
        index++
        continue
      }
      field += char
      index++
      continue
    }
    if (char === '"') {
      inQuotes = true
      index++
      continue
    }
    if (char === delimiter) {
      row.push(field)
      field = ''
      index++
      continue
    }
    if (char === '\r') {
      index++
      continue
    }
    if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      index++
      continue
    }
    field += char
    index++
  }

  row.push(field)
  rows.push(row)
  return rows.filter((item) => !(item.length === 1 && item[0].trim() === ''))
}

function castValue(value: string, autoType: boolean): unknown {
  if (!autoType) return value
  const trimmed = value.trim()
  if (trimmed === '') return ''
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed)
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  if (trimmed === 'null') return null
  return value
}

function toJson(csv: string, delimiter: string, hasHeader: boolean, autoType: boolean): string {
  const rows = parseCsv(csv, delimiter)
  if (rows.length === 0) return ''
  if (!hasHeader) {
    return JSON.stringify(
      rows.map((row) => row.map((cell) => castValue(cell, autoType))),
      null,
      2,
    )
  }
  const header = rows[0].map((cell) => cell.trim() || 'column')
  const records = rows.slice(1).map((row) => {
    const record: Record<string, unknown> = {}
    header.forEach((key, index) => {
      record[key] = castValue(row[index] ?? '', autoType)
    })
    return record
  })
  return JSON.stringify(records, null, 2)
}

function escapeCell(value: unknown, delimiter: string): string {
  const text =
    value === null || value === undefined
      ? ''
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value)
  if (text.includes('"') || text.includes(delimiter) || /[\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function toCsv(json: string, delimiter: string): string {
  const parsed: unknown = JSON.parse(json)
  const rows: Record<string, unknown>[] = Array.isArray(parsed)
    ? parsed.map((item) => (item && typeof item === 'object' ? (item as Record<string, unknown>) : { value: item }))
    : [parsed as Record<string, unknown>]

  if (rows.length === 0) return ''
  const headers: string[] = []
  rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (!headers.includes(key)) headers.push(key)
    })
  })

  const headerLine = headers.map((key) => escapeCell(key, delimiter)).join(delimiter)
  const body = rows.map((row) =>
    headers.map((key) => escapeCell(row[key], delimiter)).join(delimiter),
  )
  return [headerLine, ...body].join('\n')
}

const SAMPLE_CSV = `id,name,role,score
1,张三,前端,92.5
2,李四,后端,88
3,王五,"全栈, 兼运维",95`

export default function CsvJsonTool() {
  const [mode, setMode] = useState<Mode>('csv2json')
  const [input, setInput] = useState('')
  const [delimiter, setDelimiter] = useState(',')
  const [hasHeader, setHasHeader] = useState('yes')
  const [autoType, setAutoType] = useState('yes')
  const toast = useToast()

  const output = useMemo(() => {
    if (!input.trim()) return { value: '', error: '' }
    try {
      const value =
        mode === 'csv2json'
          ? toJson(input, delimiter, hasHeader === 'yes', autoType === 'yes')
          : toCsv(input, delimiter)
      return { value, error: '' }
    } catch (error) {
      return { value: '', error: error instanceof Error ? error.message : '转换失败' }
    }
  }, [input, mode, delimiter, hasHeader, autoType])

  const placeholder =
    mode === 'csv2json'
      ? '粘贴 CSV 内容，或点击「填入示例」'
      : '[{"id":1,"name":"张三","role":"前端"}]'

  return (
    <ToolLayout title="CSV ↔ JSON" description="在表格文本与 JSON 之间互转，自动处理引号转义与数字类型">
      <Panel
        title="输入"
        action={
          <div className="row">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'csv2json', label: 'CSV → JSON' },
                { value: 'json2csv', label: 'JSON → CSV' },
              ]}
            />
            <Button
              variant="ghost"
              onClick={() => setInput(mode === 'csv2json' ? SAMPLE_CSV : '[{"id":1,"name":"张三","score":92.5}]')}
            >
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} placeholder={placeholder} rows={9} />

        <div className={styles.options}>
          <Field label="分隔符">
            <Select
              value={delimiter}
              onChange={setDelimiter}
              ariaLabel="分隔符"
              options={[
                { value: ',', label: '逗号 ,' },
                { value: ';', label: '分号 ;' },
                { value: '\t', label: '制表符 Tab' },
                { value: '|', label: '竖线 |' },
              ]}
            />
          </Field>
          {mode === 'csv2json' && (
            <>
              <Field label="首行是表头">
                <Segmented
                  value={hasHeader}
                  onChange={setHasHeader}
                  options={[
                    { value: 'yes', label: '是' },
                    { value: 'no', label: '否' },
                  ]}
                />
              </Field>
              <Field label="自动识别类型">
                <Segmented
                  value={autoType}
                  onChange={setAutoType}
                  options={[
                    { value: 'yes', label: '数字/布尔' },
                    { value: 'no', label: '全部字符串' },
                  ]}
                />
              </Field>
            </>
          )}
        </div>

        {output.error && <div className={styles.error}>✗ {output.error}</div>}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!output.value}
            onClick={async () => {
              if (await copyText(output.value)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output.value} rows={14} />
      </Panel>
    </ToolLayout>
  )
}
