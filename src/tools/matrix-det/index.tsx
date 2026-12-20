import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'
import { fmt } from '../../shared/lib/expr'

const parseMatrix = (text: string): number[][] => {
  const rows = text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
  const matrix = rows.map((line) => line.split(/[\s,;]+/).map(Number))
  const width = matrix[0]?.length ?? 0
  if (width === 0) throw new Error('矩阵为空')
  if (matrix.some((row) => row.length !== width)) throw new Error('每行列数需一致')
  if (matrix.some((row) => row.some((value) => !Number.isFinite(value)))) throw new Error('存在非数字元素')
  if (matrix.length > 6 || width > 6) throw new Error('最多支持 6 × 6')
  return matrix
}

/** 高斯消元求行列式（部分主元） */
const determinant = (input: number[][]): number => {
  const n = input.length
  if (n !== input[0].length) return Number.NaN
  const a = input.map((row) => [...row])
  let det = 1
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-12) return 0
    if (pivot !== col) {
      ;[a[pivot], a[col]] = [a[col], a[pivot]]
      det = -det
    }
    det *= a[col][col]
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / a[col][col]
      for (let k = col; k < n; k++) a[row][k] -= factor * a[col][k]
    }
  }
  return det
}

const rankOf = (input: number[][]): number => {
  const a = input.map((row) => [...row])
  const rows = a.length
  const cols = a[0].length
  let rank = 0
  for (let col = 0; col < cols && rank < rows; col++) {
    let pivot = rank
    for (let row = rank + 1; row < rows; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-12) continue
    ;[a[pivot], a[rank]] = [a[rank], a[pivot]]
    const lead = a[rank][col]
    for (let k = col; k < cols; k++) a[rank][k] /= lead
    for (let row = 0; row < rows; row++) {
      if (row === rank) continue
      const factor = a[row][col]
      if (Math.abs(factor) < 1e-15) continue
      for (let k = col; k < cols; k++) a[row][k] -= factor * a[rank][k]
    }
    rank += 1
  }
  return rank
}

const inverseOf = (input: number[][]): number[][] | null => {
  const n = input.length
  if (n !== input[0].length) return null
  const a = input.map((row, index) => [...row, ...Array.from({ length: n }, (_, k) => (k === index ? 1 : 0))])
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-12) return null
    ;[a[pivot], a[col]] = [a[col], a[pivot]]
    const lead = a[col][col]
    for (let k = 0; k < 2 * n; k++) a[col][k] /= lead
    for (let row = 0; row < n; row++) {
      if (row === col) continue
      const factor = a[row][col]
      if (Math.abs(factor) < 1e-15) continue
      for (let k = 0; k < 2 * n; k++) a[row][k] -= factor * a[col][k]
    }
  }
  return a.map((row) => row.slice(n).map((value) => (Math.abs(value) < 1e-12 ? 0 : value)))
}

export default function MatrixDetTool() {
  const [raw, setRaw] = useState('2 1 0\n1 3 1\n0 1 2')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const matrix = parseMatrix(raw)
      const n = matrix.length
      const square = matrix.length === matrix[0].length
      const det = square ? determinant(matrix) : Number.NaN
      const rank = rankOf(matrix)
      const trace = square ? matrix.reduce((acc, row, index) => acc + row[index], 0) : Number.NaN
      const inverse = square ? inverseOf(matrix) : null
      const symmetric =
        square && matrix.every((row, i) => row.every((value, j) => Math.abs(value - matrix[j][i]) < 1e-12))
      const rows: [string, string][] = [
        ['形状', `${n} × ${matrix[0].length}`],
        ['秩 rank', String(rank)],
      ]
      if (square) {
        rows.push(['行列式 det', fmt(det, 10)])
        rows.push(['迹 trace', fmt(trace, 10)])
        rows.push(['是否可逆', Math.abs(det) > 1e-12 ? '可逆（det ≠ 0）' : '不可逆（det = 0）'])
        rows.push(['是否对称', symmetric ? '对称矩阵' : '非对称'])
        rows.push(['满秩', rank === n ? '满秩' : `不满秩（秩 ${rank} < ${n}）`])
      } else {
        rows.push(['行列式', '非方阵没有行列式'])
      }
      return { error: '', rows, inverse, n }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '矩阵格式有误', rows: [] as [string, string][], inverse: null, n: 0 }
    }
  }, [raw])

  const inverseText = result.inverse
    ? result.inverse.map((row) => row.map((value) => Number(value.toFixed(6)).toString().padStart(10)).join(' ')).join('\n')
    : ''

  return (
    <ToolLayout title="行列式与逆矩阵" description="最多 6×6，行列式用部分主元高斯消元，逆矩阵用增广矩阵消元到单位阵">
      <Panel
        title="矩阵（每行一组，空格或逗号分隔）"
        action={
          <Button
            variant="ghost"
            onClick={() => copyText(inverseText).then((ok) => toast(ok ? '逆矩阵已复制' : '没有可复制的逆矩阵', ok ? 'success' : 'error'))}
          >
            复制逆矩阵
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={6} placeholder={'2 1 0\n1 3 1\n0 1 2'} />
        <p className="faint" style={{ marginTop: 10 }}>
          元素支持小数与负数；行列式的数值误差会随阶数放大，接近 0 时按「奇异」处理（阈值 1e-12）。
        </p>
      </Panel>

      <Panel title="结果">
        {result.error ? (
          <p className="faint">{result.error}</p>
        ) : (
          <>
            <table className="data-table">
              <tbody>
                {result.rows.map(([label, cell]) => (
                  <tr key={label}>
                    <td style={{ width: 180 }}>{label}</td>
                    <td className="mono">{cell}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 14 }}>
              <div className="faint" style={{ fontSize: 12.5, marginBottom: 6 }}>
                逆矩阵 A⁻¹{result.inverse ? '' : '（不存在）'}
              </div>
              <pre className="mono" style={{ margin: 0, padding: 14, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', overflowX: 'auto' }}>
                {result.inverse ? inverseText : '—'}
              </pre>
            </div>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
