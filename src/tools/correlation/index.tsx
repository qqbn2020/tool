import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'
import { fmt } from '../../shared/lib/expr'

type Method = 'pearson' | 'spearman'

const parseTable = (text: string): { names: string[]; columns: number[][] } | { error: string } => {
  const rows = text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
  if (rows.length < 3) return { error: '至少需要 1 行表头 + 2 行数据' }
  const split = (line: string) => line.split(/[\t,;]/).map((cell) => cell.trim())
  const header = split(rows[0])
  const width = header.length
  if (width < 2) return { error: '至少需要两列数据' }
  const columns: number[][] = header.map(() => [])
  for (const line of rows.slice(1)) {
    const cells = split(line)
    if (cells.length < width) return { error: `数据列数不足：${line}` }
    for (let index = 0; index < width; index++) {
      const value = Number(cells[index])
      columns[index].push(Number.isFinite(value) ? value : Number.NaN)
    }
  }
  return { names: header, columns }
}

const ranks = (values: number[]): number[] => {
  const order = values.map((value, index) => ({ value, index })).sort((left, right) => left.value - right.value)
  const result = new Array<number>(values.length).fill(0)
  let index = 0
  while (index < order.length) {
    let end = index
    while (end + 1 < order.length && order[end + 1].value === order[index].value) end += 1
    const average = (index + end) / 2 + 1
    for (let cursor = index; cursor <= end; cursor++) result[order[cursor].index] = average
    index = end + 1
  }
  return result
}

const pearson = (left: number[], right: number[]): number => {
  const pairs = left.map((value, index) => [value, right[index]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b))
  const n = pairs.length
  if (n < 2) return Number.NaN
  const meanA = pairs.reduce((acc, [a]) => acc + a, 0) / n
  const meanB = pairs.reduce((acc, [, b]) => acc + b, 0) / n
  let cov = 0
  let varA = 0
  let varB = 0
  for (const [a, b] of pairs) {
    cov += (a - meanA) * (b - meanB)
    varA += (a - meanA) ** 2
    varB += (b - meanB) ** 2
  }
  if (varA === 0 || varB === 0) return Number.NaN
  return cov / Math.sqrt(varA * varB)
}

interface CorrResult {
  error: string
  names: string[]
  matrix: number[][]
  pairs: { a: string; b: string; value: number }[]
  rows: number
}

export default function CorrelationTool() {
  const [raw, setRaw] = useState('身高,体重,年龄\n172,62,25\n165,55,31\n180,78,28\n158,48,22\n175,70,45\n168,58,36\n182,80,29\n160,52,41')
  const [method, setMethod] = useState<Method>('pearson')
  const toast = useToast()

  const result = useMemo<CorrResult>(() => {
    const empty: CorrResult = { error: '', names: [], matrix: [], pairs: [], rows: 0 }
    const parsed = parseTable(raw)
    if ('error' in parsed) return { ...empty, error: parsed.error }
    const { names, columns } = parsed
    const prepared = columns.map((column, index) => {
      if (columns[index].length < 2) return column
      return method === 'spearman' ? ranks(column) : column
    })
    const matrix = names.map((_, rowIndex) => names.map((__, colIndex) => pearson(prepared[rowIndex], prepared[colIndex])))
    const pairs: { a: string; b: string; value: number }[] = []
    for (let row = 0; row < names.length; row++) {
      for (let col = row + 1; col < names.length; col++) {
        const value = matrix[row][col]
        if (Number.isFinite(value)) pairs.push({ a: names[row], b: names[col], value })
      }
    }
    pairs.sort((left, right) => Math.abs(right.value) - Math.abs(left.value))
    return { error: '', names, matrix, pairs, rows: columns[0].length }
  }, [raw, method])

  const matrixText = useMemo(() => {
    if (result.error) return ''
    const { names, matrix } = result
    const head = ['', ...names].join('\t')
    const body = matrix.map((row, index) => [names[index], ...row.map((value) => (Number.isFinite(value) ? value.toFixed(4) : 'NA'))].join('\t'))
    return [head, ...body].join('\n')
  }, [result])

  const shade = (value: number) => {
    if (!Number.isFinite(value)) return 'transparent'
    const strength = Math.min(1, Math.abs(value))
    const color = value >= 0 ? '99, 102, 241' : '244, 63, 94'
    return `rgba(${color}, ${0.1 + strength * 0.55})`
  }

  return (
    <ToolLayout title="相关性矩阵" description="表头一行 + 数据多行，直接得到两两相关系数，正负相关一眼看清">
      <Panel
        title="数据（第一行为列名）"
        action={
          <Segmented
            value={method}
            onChange={setMethod}
            options={[
              { value: 'pearson', label: 'Pearson' },
              { value: 'spearman', label: 'Spearman' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={8} placeholder={'列名A,列名B,列名C\n1,2,3\n4,5,6'} />
        <div className="row" style={{ marginTop: 12, gap: 10 }}>
          <Button
            variant="ghost"
            onClick={() => copyText(matrixText).then((ok) => toast(ok ? '矩阵已复制（TSV，可直接贴进表格）' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制矩阵
          </Button>
          <span className="faint" style={{ fontSize: 12.5, alignSelf: 'center' }}>
            支持逗号、分号、Tab 分隔；空值或非数字会被跳过
          </span>
        </div>
      </Panel>

      <Panel title="结果">
        {result.error ? (
          <p className="faint">{result.error}</p>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th />
                  {result.names.map((name) => (
                    <th key={name}>{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.matrix.map((row, rowIndex) => (
                  <tr key={result.names[rowIndex]}>
                    <td style={{ fontWeight: 600 }}>{result.names[rowIndex]}</td>
                    {row.map((value, colIndex) => (
                      <td
                        key={`${rowIndex}-${colIndex}`}
                        className="mono"
                        style={{ background: shade(value), textAlign: 'right' }}
                        title={`${result.names[rowIndex]} ↔ ${result.names[colIndex]}`}
                      >
                        {Number.isFinite(value) ? value.toFixed(3) : 'NA'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              共 {result.rows} 行数据；|r| ≥ 0.8 强相关，0.5–0.8 中等，0.3–0.5 弱相关，&lt; 0.3 基本无关。样本量过小（n &lt; 30）时相关系数波动很大。
            </p>
            {result.pairs.length > 0 && (
              <div className="stack" style={{ marginTop: 12, gap: 6 }}>
                {result.pairs.slice(0, 5).map((pair) => (
                  <div key={`${pair.a}-${pair.b}`} className="row" style={{ gap: 8, alignItems: 'baseline' }}>
                    <span className="chip">{pair.value >= 0 ? '正相关' : '负相关'}</span>
                    <span>
                      {pair.a} ↔ {pair.b}
                    </span>
                    <span className="mono">{fmt(pair.value, 6)}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Panel>

      <Panel title="怎么读">
        <p className="faint" style={{ margin: 0, lineHeight: 1.7 }}>
          Pearson 衡量线性关系，对极端值敏感；Spearman 先转成秩再算，适合单调但非线性的数据或含离群点的数据。相关系数只说明同向/反向变化，不能证明因果。
        </p>
      </Panel>
    </ToolLayout>
  )
}
