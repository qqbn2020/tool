import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './matrix.module.css'

type Op = 'add' | 'sub' | 'mul' | 'transpose' | 'det' | 'inverse'

function parseMatrix(text: string, label: string): number[][] {
  const rows = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (rows.length === 0) throw new Error(`${label} 不能为空`)
  const grid = rows.map((line, index) => {
    const cells = line.split(/[\s,，;\t]+/).filter(Boolean).map((cell) => Number(cell))
    if (cells.some((value) => !Number.isFinite(value))) {
      throw new Error(`${label} 第 ${index + 1} 行含非法数字`)
    }
    return cells
  })
  const width = grid[0].length
  if (grid.some((row) => row.length !== width)) throw new Error(`${label} 每行列数需一致`)
  return grid
}

function format(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const rounded = Number(value.toFixed(6))
  return String(Object.is(rounded, -0) ? 0 : rounded)
}

function determinant(matrix: number[][]): number {
  const size = matrix.length
  const a = matrix.map((row) => [...row])
  let det = 1
  for (let col = 0; col < size; col++) {
    let pivot = col
    for (let row = col + 1; row < size; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    }
    if (Math.abs(a[pivot][col]) < 1e-12) return 0
    if (pivot !== col) {
      ;[a[pivot], a[col]] = [a[col], a[pivot]]
      det = -det
    }
    det *= a[col][col]
    for (let row = col + 1; row < size; row++) {
      const factor = a[row][col] / a[col][col]
      for (let k = col; k < size; k++) a[row][k] -= factor * a[col][k]
    }
  }
  return det
}

function inverse(matrix: number[][]): number[][] {
  const size = matrix.length
  const a = matrix.map((row, index) => [
    ...row,
    ...Array.from({ length: size }, (_, column) => (column === index ? 1 : 0)),
  ])
  for (let col = 0; col < size; col++) {
    let pivot = col
    for (let row = col + 1; row < size; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    }
    if (Math.abs(a[pivot][col]) < 1e-12) throw new Error('矩阵不可逆（行列式为 0）')
    ;[a[pivot], a[col]] = [a[col], a[pivot]]
    const divisor = a[col][col]
    for (let k = 0; k < size * 2; k++) a[col][k] /= divisor
    for (let row = 0; row < size; row++) {
      if (row === col) continue
      const factor = a[row][col]
      if (factor === 0) continue
      for (let k = 0; k < size * 2; k++) a[row][k] -= factor * a[col][k]
    }
  }
  return a.map((row) => row.slice(size))
}

const SAMPLE_A = '1 2 3\n4 5 6'
const SAMPLE_B = '7 8\n9 10\n11 12'

export default function MatrixTool() {
  const [a, setA] = useState(SAMPLE_A)
  const [b, setB] = useState(SAMPLE_B)
  const [op, setOp] = useState<Op>('mul')
  const toast = useToast()

  const needsB = op === 'add' || op === 'sub' || op === 'mul'

  const { result, heading, error } = useMemo(() => {
    try {
      const left = parseMatrix(a, '矩阵 A')
      const right = needsB ? parseMatrix(b, '矩阵 B') : null
      if (op === 'transpose') {
        const out = left[0].map((_, column) => left.map((row) => row[column]))
        return { result: out, heading: `Aᵀ（${out.length} × ${out[0].length}）`, error: '' }
      }
      if (op === 'det') {
        if (left.length !== left[0].length) return { result: [] as number[][], heading: '', error: '行列式要求方阵' }
        const value = determinant(left)
        return { result: [[value]], heading: `det(A)`, error: '' }
      }
      if (op === 'inverse') {
        if (left.length !== left[0].length) return { result: [], heading: '', error: '逆矩阵要求方阵' }
        const out = inverse(left)
        return { result: out, heading: `A⁻¹（${out.length} × ${out[0].length}）`, error: '' }
      }
      const other = right as number[][]
      if (op === 'add' || op === 'sub') {
        if (left.length !== other.length || left[0].length !== other[0].length) {
          return { result: [], heading: '', error: '加减法要求 A 与 B 维度相同' }
        }
        const sign = op === 'add' ? 1 : -1
        const out = left.map((row, index) => row.map((value, column) => value + sign * other[index][column]))
        return { result: out, heading: `A ${op === 'add' ? '+' : '−'} B（${out.length} × ${out[0].length}）`, error: '' }
      }
      if (left[0].length !== other.length) {
        return {
          result: [],
          heading: '',
          error: `A 的列数（${left[0].length}）必须等于 B 的行数（${other.length}）`,
        }
      }
      const out = left.map((row) =>
        other[0].map((_, column) => row.reduce((acc, value, index) => acc + value * other[index][column], 0)),
      )
      return { result: out, heading: `A × B（${out.length} × ${out[0].length}）`, error: '' }
    } catch (err) {
      return { result: [] as number[][], heading: '', error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [a, b, op, needsB])

  const plain = useMemo(() => {
    if (error || result.length === 0) return ''
    if (op === 'det') return `det(A) = ${format(result[0][0])}`
    return `${heading}\n${result.map((row) => row.map(format).join('\t')).join('\n')}`
  }, [error, result, heading, op])

  return (
    <ToolLayout
      title="矩阵计算器"
      description="按行输入矩阵，支持加减乘、转置、行列式与逆矩阵，用主元消元法计算避免精度崩坏"
    >
      <Panel
        title="运算"
        action={
          <Segmented
            value={op}
            onChange={setOp}
            options={[
              { value: 'add', label: 'A+B' },
              { value: 'sub', label: 'A−B' },
              { value: 'mul', label: 'A×B' },
              { value: 'transpose', label: '转置' },
              { value: 'det', label: '行列式' },
              { value: 'inverse', label: '逆矩阵' },
            ]}
          />
        }
      >
        <div className={styles.grid}>
          <div>
            <div className={styles.caption}>矩阵 A</div>
            <TextBox value={a} onChange={setA} rows={5} placeholder={'1 2 3\n4 5 6'} />
          </div>
          {needsB && (
            <div>
              <div className={styles.caption}>矩阵 B</div>
              <TextBox value={b} onChange={setB} rows={5} placeholder={'7 8\n9 10\n11 12'} />
            </div>
          )}
        </div>
        <div className={styles.tips}>
          <span className="chip">每行一个矩阵行，行内用空格或逗号分隔</span>
          <span className="chip">行列式与逆矩阵要求方阵</span>
        </div>
      </Panel>

      <Panel
        title={heading || '结果'}
        action={
          <Button
            disabled={!plain}
            onClick={async () => {
              if (await copyText(plain)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : op === 'det' ? (
          <div className={styles.det}>det(A) = {format(result[0][0])}</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.matrix}>
              <tbody>
                {result.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((value, columnIndex) => (
                      <td key={columnIndex}>{format(value)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
