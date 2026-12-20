import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Select, TextBox } from '../../shared/components/Controls'

interface Parsed {
  header: string[]
  rows: string[][]
  error: string
}

/** 支持双引号包裹、引号内换行与 "" 转义的最小 CSV 解析 */
function parseCsv(text: string): Parsed {
  const source = text.replace(/\r\n?/g, '\n').trim()
  if (!source) return { header: [], rows: [], error: '内容为空' }
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i += 1
        } else quoted = false
      } else cell += char
      continue
    }
    if (char === '"') {
      quoted = true
    } else if (char === ',' || char === '\t') {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  row.push(cell)
  rows.push(row)
  const header = rows[0].map((item) => item.trim())
  if (header.length < 2) return { header, rows: [], error: '至少需要两列（主键 + 至少一列数据）' }
  return { header, rows: rows.slice(1).filter((item) => item.some((value) => value.trim() !== '')), error: '' }
}

const SAMPLE_A = `id,name,price,status
1001,机械键盘,399,在售
1002,无线鼠标,129,在售
1003,显示器,1099,缺货
1004,耳机,249,在售`

const SAMPLE_B = `id,name,price,status
1001,机械键盘,379,在售
1002,无线鼠标,129,在售
1004,耳机,249,下架
1005,鼠标垫,39,在售`

interface ChangeRow {
  kind: '新增' | '删除' | '修改'
  key: string
  detail: string
}

export default function CsvDiffTool() {
  const [left, setLeft] = useState(SAMPLE_A)
  const [right, setRight] = useState(SAMPLE_B)
  const [keyName, setKeyName] = useState('id')

  const a = useMemo(() => parseCsv(left), [left])
  const b = useMemo(() => parseCsv(right), [right])

  const keyOptions = useMemo(() => {
    const names = a.header.length > 0 ? a.header : b.header
    return names.map((name, index) => ({ value: name || `第 ${index + 1} 列`, label: name || `第 ${index + 1} 列` }))
  }, [a.header, b.header])

  const activeKey = keyOptions.some((option) => option.value === keyName)
    ? keyName
    : (keyOptions[0]?.value ?? '')

  const result = useMemo(() => {
    const empty = { changes: [] as ChangeRow[], added: 0, removed: 0, modified: 0, same: 0, error: '' }
    if (a.error) return { ...empty, error: `左表：${a.error}` }
    if (b.error) return { ...empty, error: `右表：${b.error}` }
    const keyIndex = a.header.indexOf(activeKey)
    if (keyIndex < 0) return { ...empty, error: '左表里找不到该主键列' }
    if (b.header.indexOf(activeKey) < 0) return { ...empty, error: '右表里找不到该主键列' }

    const toMap = (parsed: Parsed) => {
      const map = new Map<string, string[]>()
      for (const row of parsed.rows) {
        const key = (row[parsed.header.indexOf(activeKey)] ?? '').trim()
        if (key) map.set(key, row)
      }
      return map
    }

    const mapA = toMap(a)
    const mapB = toMap(b)
    const changes: ChangeRow[] = []
    let same = 0

    for (const [key, rowA] of mapA) {
      const rowB = mapB.get(key)
      if (!rowB) {
        changes.push({ kind: '删除', key, detail: '右表中不存在该行' })
        continue
      }
      const diffs: string[] = []
      const columns = Math.max(a.header.length, b.header.length)
      for (let i = 0; i < columns; i += 1) {
        const name = a.header[i] ?? b.header[i] ?? `第 ${i + 1} 列`
        if (i === keyIndex) continue
        const va = (rowA[i] ?? '').trim()
        const vb = (rowB[i] ?? '').trim()
        if (va !== vb) diffs.push(`${name}：${va || '(空)'} → ${vb || '(空)'}`)
      }
      if (diffs.length > 0) changes.push({ kind: '修改', key, detail: diffs.join('；') })
      else same += 1
    }
    for (const key of mapB.keys()) {
      if (!mapA.has(key)) changes.push({ kind: '新增', key, detail: '左表中不存在该行' })
    }

    return {
      changes,
      added: changes.filter((row) => row.kind === '新增').length,
      removed: changes.filter((row) => row.kind === '删除').length,
      modified: changes.filter((row) => row.kind === '修改').length,
      same,
      error: '',
    }
  }, [a, b, activeKey])

  return (
    <ToolLayout
      title="CSV 按主键对比"
      description="把两份导出的 CSV 按主键对齐，只看真正变化的行和字段，不会因为行序不同就报整篇差异"
    >
      <Panel title="两份数据">
        <div className="grid2">
          <Field label="左表（旧）" hint={`${a.rows.length} 行`}>
            <TextBox value={left} onChange={setLeft} rows={9} />
          </Field>
          <Field label="右表（新）" hint={`${b.rows.length} 行`}>
            <TextBox value={right} onChange={setRight} rows={9} />
          </Field>
        </div>
        <Field label="主键列" hint="两边必须有同名列，否则按列序号对齐会错行">
          <Select value={activeKey} onChange={setKeyName} options={keyOptions} grow />
        </Field>
      </Panel>

      {result.error ? (
        <Panel title="提示">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      ) : (
        <>
          <Panel title="汇总">
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="chip">新增 {result.added}</span>
              <span className="chip">删除 {result.removed}</span>
              <span className="chip">修改 {result.modified}</span>
              <span className="chip-ok chip">无变化 {result.same}</span>
              <span className="chip">合计变化 {result.changes.length} 行</span>
            </div>
          </Panel>

          <Panel title="差异明细" action={<span className="chip">{result.changes.length} 行</span>}>
            {result.changes.length === 0 ? (
              <div className="faint" style={{ fontSize: 13 }}>两份数据完全一致。</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>类型</th>
                    <th>主键</th>
                    <th>变化</th>
                  </tr>
                </thead>
                <tbody>
                  {result.changes.map((row, index) => (
                    <tr key={`${row.kind}-${row.key}-${index}`}>
                      <td>
                        <span
                          className="chip"
                          style={{
                            color:
                              row.kind === '新增'
                                ? 'var(--success)'
                                : row.kind === '删除'
                                  ? 'var(--danger)'
                                  : 'var(--warning)',
                          }}
                        >
                          {row.kind}
                        </span>
                      </td>
                      <td className="mono">{row.key}</td>
                      <td style={{ fontSize: 13, lineHeight: 1.7 }}>{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>

          <Panel title="说明">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>按主键映射后逐字段比对，行顺序不同不影响结果；主键重复时只保留最后一次出现。</li>
              <li>字段值做首尾空格清理后比较，因此「空格差异」不会被当成修改。</li>
              <li>支持逗号或 Tab 分隔、双引号包裹、引号内换行与 `""` 转义，够应付 Excel / 数据库导出的常见情况。</li>
              <li>若主键列本身会变，请先固定主键（如订单号），否则会被判成一删一增。</li>
            </ul>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
