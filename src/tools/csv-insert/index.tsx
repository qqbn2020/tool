import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parseCsv = (source: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let index = 0; index < source.length; index++) {
    const char = source[index]
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"'
          index += 1
        } else quoted = false
      } else field += char
      continue
    }
    if (char === '"') {
      quoted = true
      continue
    }
    if (char === ',') {
      row.push(field)
      field = ''
      continue
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(field)
      if (row.some((cell) => cell.trim() !== '')) rows.push(row)
      row = []
      field = ''
      continue
    }
    field += char
  }
  row.push(field)
  if (row.some((cell) => cell.trim() !== '')) rows.push(row)
  return rows.map((line) => line.map((cell) => cell.trim()))
}

const inferType = (values: string[]): string => {
  const list = values.filter((value) => value !== '')
  if (list.length === 0) return 'VARCHAR(255)'
  if (list.every((value) => /^-?\d{1,10}$/.test(value))) return 'INT'
  if (list.every((value) => /^-?\d{1,18}$/.test(value))) return 'BIGINT'
  if (list.every((value) => /^-?\d+(\.\d+)?$/.test(value))) return 'DECIMAL(18,6)'
  if (list.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))) return 'DATE'
  if (list.every((value) => /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(value))) return 'DATETIME'
  const longest = Math.max(...list.map((value) => value.length))
  return `VARCHAR(${Math.min(4000, Math.max(32, Math.ceil((longest * 1.5) / 16) * 16))})`
}

const sqlEscape = (value: string): string => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`
const identifier = (name: string): string => `\`${name.replace(/`/g, '')}\``

const SAMPLE = `id,name,price,stock,created_at
1,机械键盘,399.00,12,2026-12-01
2,蓝牙耳机,199.50,0,2026-12-05
3,"显示器, 27寸",1299.00,5,2026-12-10`

export default function CsvInsertTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [table, setTable] = useState('products')
  const [multi, setMulti] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const out = useMemo(() => {
    const rows = parseCsv(raw)
    if (rows.length < 2) return { error: '至少需要表头 + 1 行数据', sql: '', columns: [] as string[] }
    const header = rows[0]
    const body = rows.slice(1).map((line) => header.map((_, index) => line[index] ?? ''))
    const columns = header.map((name) => identifier(name || 'col'))
    const types = header.map((_, index) => inferType(body.map((line) => line[index])))
    const create = `CREATE TABLE ${identifier(table)} (\n${header
      .map((name, index) => `  ${identifier(name || 'col')} ${types[index]}`)
      .join(',\n')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    const values = body.map(
      (line) =>
        `(${line
          .map((cell, index) => {
            if (cell === '') return 'NULL'
            return /^(INT|BIGINT|DECIMAL)/.test(types[index]) && /^-?\d+(\.\d+)?$/.test(cell) ? cell : sqlEscape(cell)
          })
          .join(', ')})`,
    )
    const insert =
      multi === 'on'
        ? `INSERT INTO ${identifier(table)} (${columns.join(', ')}) VALUES\n${values.join(',\n')};`
        : values.map((row) => `INSERT INTO ${identifier(table)} (${columns.join(', ')}) VALUES ${row};`).join('\n')
    return { error: '', sql: `${create}\n\n${insert}`, columns: header.map((name, index) => `${name} → ${types[index]}`) }
  }, [raw, table, multi])

  return (
    <ToolLayout title="CSV 转 SQL" description="CSV 首行当列名，直接出建表语句和 INSERT；逗号、引号、换行都按 CSV 规则处理">
      <Panel
        title="CSV"
        action={
          <Button variant="ghost" onClick={() => copyText(out.sql).then((ok) => toast(ok ? '已复制 SQL' : '复制失败', ok ? 'success' : 'error'))}>
            复制 SQL
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={8} placeholder="id,name,price" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="表名" inline>
            <Input value={table} onChange={setTable} placeholder="products" ariaLabel="表名" />
          </Field>
          <Field label="INSERT 写法" inline>
            <select
              value={multi}
              onChange={(event) => setMulti(event.target.value as 'on' | 'off')}
              aria-label="INSERT 写法"
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
            >
              <option value="on">批量 VALUES</option>
              <option value="off">逐行 INSERT</option>
            </select>
          </Field>
        </div>
      </Panel>

      <Panel title="SQL">
        {out.error ? (
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.sql} rows={14} />
            <p className="mono faint" style={{ marginTop: 10, lineHeight: 1.9 }}>列类型推断：{out.columns.join('；')}</p>
          </>
        )}
        <p className="faint" style={{ marginTop: 8 }}>
          类型是按值猜的，工期紧时够用；正式建表前还是按业务确认一遍，尤其是金额（DECIMAL 精度）与超长文本。
        </p>
      </Panel>
    </ToolLayout>
  )
}
