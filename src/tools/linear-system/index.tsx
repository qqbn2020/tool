import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `2 1 -1 | 8
-3 -1 2 | -11
-2 1 2 | -3`

const parse = (text: string) => {
  const rows = text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const [left, right] = line.split('|')
      const coeffs = left
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number)
      const constant = Number((right ?? '').trim())
      return { coeffs, constant }
    })
  return rows
}

const fmt = (value: number) => {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) < 1e-12) return '0'
  const rounded = Number(value.toFixed(8))
  return String(rounded)
}

interface SolveResult {
  ok: boolean
  message: string
  size: number
  rank?: number
  pivotRows: string[]
  solution: number[]
  determinant: number | null
}

const solve = (rows: Array<{ coeffs: number[]; constant: number }>): SolveResult => {
  const size = rows.length
  const empty: SolveResult = { ok: true, message: '', size, pivotRows: [], solution: [], determinant: null }
  if (size === 0) return { ...empty, ok: false, message: '请每行输入一个方程，形如 2 1 -1 | 8' }
  if (rows.some(row => row.coeffs.length !== size)) return { ...empty, ok: false, message: `需要 ${size} 个未知数（每行 ${size} 个系数）` }
  if (rows.some(row => row.coeffs.some(value => !Number.isFinite(value)) || !Number.isFinite(row.constant)))
    return { ...empty, ok: false, message: '存在无法解析的数字，请只填数字并用空格分隔' }

  const matrix = rows.map(row => [...row.coeffs, row.constant])
  let determinant = 1
  let sign = 1
  let rank = 0
  const pivotRows: string[] = []

  for (let col = 0; col < size && rank < size; col++) {
    let pivot = rank
    for (let row = rank; row < size; row++) {
      if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row
    }
    if (Math.abs(matrix[pivot][col]) < 1e-10) continue
    if (pivot !== rank) {
      const temp = matrix[pivot]
      matrix[pivot] = matrix[rank]
      matrix[rank] = temp
      sign = -sign
    }
    const pivotValue = matrix[rank][col]
    determinant *= pivotValue
    for (let row = 0; row < size; row++) {
      if (row === rank) continue
      const factor = matrix[row][col] / pivotValue
      if (factor === 0) continue
      for (let k = col; k <= size; k++) matrix[row][k] -= factor * matrix[rank][k]
    }
    pivotRows.push(`第 ${rank + 1} 个主元取自第 ${col + 1} 列：${fmt(pivotValue)}`)
    rank++
  }

  // 检查增广列是否出现 0 = 非零
  for (let row = 0; row < size; row++) {
    const allZero = matrix[row].slice(0, size).every(value => Math.abs(value) < 1e-10)
    if (allZero && Math.abs(matrix[row][size]) > 1e-10) {
      return { ...empty, ok: false, message: '无解：化简后出现 0 = 非零 的矛盾方程', rank, pivotRows, determinant: 0 }
    }
  }

  if (rank < size) {
    return {
      ...empty,
      message: `无穷多解：系数矩阵秩为 ${rank}，小于未知数个数 ${size}，有 ${size - rank} 个自由变量`,
      rank,
      pivotRows,
      determinant: 0,
    }
  }

  const solution: number[] = []
  const columnOfRow: number[] = []
  for (let row = 0; row < size; row++) {
    let col = 0
    while (col < size && Math.abs(matrix[row][col]) < 1e-10) col++
    columnOfRow[row] = col
  }
  for (let row = 0; row < size; row++) {
    const col = columnOfRow[row]
    solution[col] = matrix[row][size] / matrix[row][col]
  }

  return {
    ok: true,
    message: '唯一解',
    size,
    rank,
    pivotRows,
    solution,
    determinant: sign * determinant,
  }
}

export default function LinearSystemTool() {
  const [text, setText] = useState(SAMPLE)
  const toast = useToast()

  const rows = useMemo(() => parse(text), [text])
  const result = useMemo(() => solve(rows), [rows])

  const report = useMemo(() => {
    if (!result.ok) return result.message
    const names = ['x', 'y', 'z', 'w', 'v', 'u']
    const lines = [`唯一解（${result.size} 元一次方程组）`]
    result.solution.forEach((value, index) => {
      lines.push(`${names[index] ?? `x${index + 1}`} = ${fmt(value)}`)
    })
    if (result.determinant !== null) lines.push('', `系数行列式 det = ${fmt(result.determinant)}`)
    lines.push('', '主元：', ...result.pivotRows)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout description="每行一个方程，系数在前、等号后的常数放在 | 之后，例如 2 1 -1 | 8。支持任意元数，用高斯消元并判定唯一解、无解或无穷多解。">
      <Panel
        title="增广矩阵"
        action={
          <Button
            variant="ghost"
            onClick={() => {
              setText(SAMPLE)
              toast('已载入示例', 'info')
            }}
          >
            载入示例
          </Button>
        }
      >
        <TextBox value={text} onChange={setText} rows={6} />
        <div className="faint" style={{ marginTop: 8 }}>
          识别到 {rows.length} 个方程{rows.length > 0 ? `，每行 ${rows[0].coeffs.length} 个系数` : ''}
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={10} />
      </Panel>
    </ToolLayout>
  )
}
