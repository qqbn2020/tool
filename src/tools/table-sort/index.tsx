import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `name,qty,price,date
键盘,3,199,2026-01-08
显示器,1,1299,2026-03-02
鼠标,12,59.9,2025-11-21
"耳机, 降噪",2,899,2026-02-14`

const parseCsv = (text: string, delimiter: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i += 1
        } else quoted = false
      } else cell += char
    } else if (char === '"') quoted = true
    else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (char !== '\r') cell += char
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((items) => items.some((item) => item.trim() !== ''))
}

const toCell = (value: string): string => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

const numeric = (value: string): number | null => {
  const trimmed = value.trim().replace(/,/g, '')
  if (!trimmed || !/^-?\d*\.?\d+(e-?\d+)?$/i.test(trimmed)) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

export default function TableSortTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [delimiter, setDelimiter] = useState<'comma' | 'tab'>('comma')
  const [column, setColumn] = useState('2')
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc')
  const [keyword, setKeyword] = useState('')
  const [keywordColumn, setKeywordColumn] = useState('0')
  const toast = useToast()

  const parsed = useMemo(() => {
    const rows = parseCsv(raw.replace(/\r\n/g, '\n').trim(), delimiter === 'tab' ? '\t' : ',')
    if (!rows.length) return { header: [] as string[], body: [] as string[][] }
    return { header: rows[0], body: rows.slice(1) }
  }, [raw, delimiter])

  const result = useMemo(() => {
    const col = Math.max(0, Math.min(parsed.header.length - 1, Number(column) || 0))
    const kwCol = Number(keywordColumn) || 0
    let rows = parsed.body
    const kw = keyword.trim().toLowerCase()
    if (kw) {
      rows =
        kwCol === 0
          ? rows.filter((row) => row.some((cell) => cell.toLowerCase().includes(kw)))
          : rows.filter((row) => (row[kwCol] ?? '').toLowerCase().includes(kw))
    }
    const sorted = [...rows].sort((a, b) => {
      const left = a[col] ?? ''
      const right = b[col] ?? ''
      const ln = numeric(left)
      const rn = numeric(right)
      const cmp = ln !== null && rn !== null ? ln - rn : left.localeCompare(right, 'zh-Hans-CN', { numeric: true })
      return direction === 'asc' ? cmp : -cmp
    })
    return { header: parsed.header, rows: sorted, col }
  }, [parsed, column, direction, keyword, keywordColumn])

  const csv = useMemo(() => {
    if (!result.header.length) return ''
    return [result.header, ...result.rows].map((row) => row.map(toCell).join(delimiter === 'tab' ? '\t' : ',')).join('\n')
  }, [result, delimiter])

  const preview = useMemo(() => result.rows.slice(0, 12), [result])

  return (
    <ToolLayout title="CSV 排序筛选" description="表格软件开着太慢、脚本又懒得写时，粘进来按某列排一下再粘回去">
      <Panel title="CSV 数据">
        <TextBox value={raw} onChange={setRaw} rows={9} mono placeholder="第一行为表头" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={delimiter}
            onChange={(value) => setDelimiter(value as 'comma' | 'tab')}
            options={[
              { value: 'comma', label: '逗号' },
              { value: 'tab', label: 'Tab' },
            ]}
          />
          <Field label="排序列（从 0 起）" inline>
            <Input value={column} onChange={setColumn} type="number" min={0} ariaLabel="排序列" style={{ width: 90 }} />
          </Field>
          <Segmented
            value={direction}
            onChange={(value) => setDirection(value as 'asc' | 'desc')}
            options={[
              { value: 'asc', label: '升序' },
              { value: 'desc', label: '降序' },
            ]}
          />
          <Field label="关键词" inline>
            <Input value={keyword} onChange={setKeyword} placeholder="留空不过滤" ariaLabel="关键词" />
          </Field>
          <Field label="过滤列" inline hint="0 = 全列搜索">
            <Input value={keywordColumn} onChange={setKeywordColumn} type="number" min={0} ariaLabel="过滤列" style={{ width: 90 }} />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          {result.header.map((name, index) => (
            <button
              key={`${name}-${index}`}
              type="button"
              className="chip"
              style={{ cursor: 'pointer', borderColor: index === result.col ? 'var(--accent)' : undefined }}
              onClick={() => setColumn(String(index))}
            >
              {index} · {name || '（空列名）'}
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="结果"
        action={<Button variant="ghost" disabled={!csv} onClick={() => copyText(csv).then((ok) => toast(ok ? '已复制 CSV' : '复制失败', ok ? 'success' : 'error'))}>复制 CSV</Button>}
      >
        <table className="data-table">
          <thead>
            <tr>
              {result.header.map((name, index) => (
                <th key={`${name}-${index}`} style={{ color: index === result.col ? 'var(--accent)' : undefined }}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, index) => (
              <tr key={index}>
                {result.header.map((_, cellIndex) => (
                  <td key={cellIndex} className={numeric(row[cellIndex] ?? '') !== null ? 'mono' : undefined}>{row[cellIndex]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>
          共 {result.rows.length} 行（预览前 {preview.length} 行）· 原始 {parsed.body.length} 行
        </p>
      </Panel>

      <Panel title="CSV 输出">
        <ResultBox value={csv} rows={12} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          数字列按数值比较（<code className="mono">59.9 &lt; 899</code>），其余按中文拼音 + 数字序比较，
          所以 <code className="mono">2 月</code> 会排在 <code className="mono">10 月</code> 前。
          含逗号、引号、换行的单元格自动加引号转义，粘回 Excel 不会错列。
        </p>
      </Panel>
    </ToolLayout>
  )
}
