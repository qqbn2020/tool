import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { TextBox } from '../../shared/components/Controls'

type Complex = [number, number]

const add = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]]
const sub = (a: Complex, b: Complex): Complex => [a[0] - b[0], a[1] - b[1]]
const mul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const div = (a: Complex, b: Complex): Complex => {
  const denom = b[0] * b[0] + b[1] * b[1] || 1
  return [(a[0] * b[0] + a[1] * b[1]) / denom, (a[1] * b[0] - a[0] * b[1]) / denom]
}
const abs = (a: Complex): number => Math.hypot(a[0], a[1])

const fmtNumber = (value: number): string => {
  if (Math.abs(value) < 1e-12) return '0'
  const rounded = Number(value.toFixed(6))
  return String(rounded)
}

const fmtComplex = ([re, im]: Complex): string => {
  const real = fmtNumber(re)
  const imaginary = Math.abs(im) < 1e-10 ? '0' : fmtNumber(Math.abs(im))
  if (imaginary === '0') return real
  const sign = im < 0 ? '−' : '+'
  return `${real} ${sign} ${imaginary}i`
}

const parseMatrix = (raw: string): number[][] => {
  const rows = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/[\s,]+/).map(Number))
  const size = rows.length
  if (size < 2 || size > 3) throw new Error('只支持 2×2 与 3×3 矩阵')
  for (const row of rows) {
    if (row.length !== size || row.some((value) => !Number.isFinite(value))) throw new Error('每行元素个数要与行数一致，且都是数字')
  }
  return rows
}

const trace = (matrix: number[][]): number => matrix.reduce((acc, row, index) => acc + row[index], 0)

const determinant = (matrix: number[][]): number => {
  if (matrix.length === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]
  const [[a, b, c], [d, e, f], [g, h, i]] = matrix
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
}

const charPoly = (matrix: number[][]): number[] => {
  if (matrix.length === 2) return [1, -trace(matrix), determinant(matrix)]
  const size = 3
  const identity = (scale: number) => Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => (row === col ? scale : 0)))
  const multiply = (left: number[][], right: number[][]): number[][] =>
    left.map((row) => right[0].map((_, col) => row.reduce((acc, value, index) => acc + value * right[index][col], 0)))
  const subtract = (left: number[][], right: number[][]): number[][] => left.map((row, r) => row.map((value, c) => value - right[r][c]))
  let current = matrix.map((row) => [...row])
  const coefficients = [1]
  for (let step = 1; step <= size; step++) {
    coefficients.push(-trace(current) / step)
    if (step < size) current = multiply(matrix, subtract(current, identity(-coefficients[step])))
  }
  return [1, ...coefficients.slice(1)]
}

const polyValue = (coefficients: number[], z: Complex): Complex =>
  coefficients.reduce<Complex>((acc, coefficient) => add(mul(acc, z), [coefficient, 0]), [0, 0])

const roots = (coefficients: number[]): Complex[] => {
  const degree = coefficients.length - 1
  const leading = coefficients[0]
  const normalized = coefficients.map((value) => value / leading)
  let current: Complex[] = Array.from({ length: degree }, (_, index) => {
    const angle = (2 * Math.PI * index) / degree + 0.4
    return [Math.cos(angle) * 0.9, Math.sin(angle) * 0.9]
  })
  for (let iteration = 0; iteration < 400; iteration++) {
    let moved = 0
    const next = current.map((root, index) => {
      let denominator: Complex = [1, 0]
      current.forEach((other, otherIndex) => {
        if (otherIndex !== index) denominator = mul(denominator, sub(root, other))
      })
      if (abs(denominator) < 1e-14) return root
      const delta = div(polyValue(normalized, root), denominator)
      moved = Math.max(moved, abs(delta))
      return sub(root, delta)
    })
    current = next
    if (moved < 1e-13) break
  }
  return current
    .map((root): Complex => [Math.abs(root[0]) < 1e-9 ? 0 : root[0], Math.abs(root[1]) < 1e-9 ? 0 : root[1]])
    .sort((a, b) => (b[1] === 0 ? 1 : 0) - (a[1] === 0 ? 1 : 0) || b[0] - a[0])
}

const nullVector = (matrix: number[][], lambda: number): number[] | null => {
  const size = matrix.length
  const work = matrix.map((row, r) => row.map((value, c) => (r === c ? value - lambda : value)))
  const pivotColumns: number[] = []
  let row = 0
  for (let col = 0; col < size && row < size; col++) {
    let best = row
    for (let candidate = row; candidate < size; candidate++) {
      if (Math.abs(work[candidate][col]) > Math.abs(work[best][col])) best = candidate
    }
    if (Math.abs(work[best][col]) < 1e-10) continue
    ;[work[row], work[best]] = [work[best], work[row]]
    const pivot = work[row][col]
    for (let k = col; k < size; k++) work[row][k] /= pivot
    for (let other = 0; other < size; other++) {
      if (other === row) continue
      const factor = work[other][col]
      if (Math.abs(factor) < 1e-14) continue
      for (let k = col; k < size; k++) work[other][k] -= factor * work[row][k]
    }
    pivotColumns.push(col)
    row += 1
  }
  const free = [...Array(size).keys()].find((col) => !pivotColumns.includes(col))
  if (free === undefined) return null
  const vector = Array.from({ length: size }, () => 0)
  vector[free] = 1
  pivotColumns.forEach((col, index) => {
    vector[col] = -work[index][free]
  })
  const norm = Math.hypot(...vector)
  return norm === 0 ? null : vector.map((value) => Number((value / norm).toFixed(6)))
}

export default function EigenTool() {
  const [raw, setRaw] = useState('4 1 2\n1 3 0\n2 0 5')

  const out = useMemo(() => {
    try {
      const matrix = parseMatrix(raw)
      const size = matrix.length
      const coefficients = charPoly(matrix)
      const values = roots(coefficients)
      const realLambdas = values.filter(([, im]) => Math.abs(im) < 1e-8).map(([re]) => re)
      const pairs = realLambdas.map((lambda) => ({ lambda, vector: nullVector(matrix, lambda) }))
      const polyText =
        size === 2
          ? `λ² ${coefficients[1] < 0 ? '−' : '+'} ${fmtNumber(Math.abs(coefficients[1]))}λ ${coefficients[2] < 0 ? '−' : '+'} ${fmtNumber(Math.abs(coefficients[2]))} = 0`
          : `λ³ ${coefficients[1] < 0 ? '−' : '+'} ${fmtNumber(Math.abs(coefficients[1]))}λ² ${coefficients[2] < 0 ? '−' : '+'} ${fmtNumber(Math.abs(coefficients[2]))}λ ${coefficients[3] < 0 ? '−' : '+'} ${fmtNumber(Math.abs(coefficients[3]))} = 0`
      return { error: '', size, values, pairs, polyText, tr: trace(matrix), det: determinant(matrix) }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '矩阵解析失败', size: 0, values: [] as Complex[], pairs: [] as { lambda: number; vector: number[] | null }[], polyText: '', tr: 0, det: 0 }
    }
  }, [raw])

  return (
    <ToolLayout title="矩阵特征值" description="解 |A − λI| = 0，给出特征值、特征多项式与特征向量，复特征值也能算">
      <Panel title="矩阵" action={<span className="faint" style={{ fontSize: 12 }}>每行一组，空格或逗号分隔</span>}>
        <TextBox value={raw} onChange={setRaw} rows={4} placeholder={'4 1 2\n1 3 0\n2 0 5'} />
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 180 }}>特征多项式</td>
                  <td className="mono">{out.polyText}</td>
                </tr>
                {out.values.map((value, index) => (
                  <tr key={index}>
                    <td>特征值 λ{index + 1}</td>
                    <td className="mono">{fmtComplex(value)}</td>
                  </tr>
                ))}
                <tr>
                  <td>迹 trace（= Σλ）</td>
                  <td className="mono">{fmtNumber(out.tr)}</td>
                </tr>
                <tr>
                  <td>行列式 det（= Πλ）</td>
                  <td className="mono">{fmtNumber(out.det)}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="特征向量（实特征值）">
            {out.pairs.length === 0 ? (
              <p className="faint" style={{ margin: 0 }}>全部是复特征值，实平面内没有不变方向（如旋转矩阵）。</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 140 }}>λ</th>
                    <th>特征向量（已归一化）</th>
                  </tr>
                </thead>
                <tbody>
                  {out.pairs.map(({ lambda, vector }, index) => (
                    <tr key={index}>
                      <td className="mono">{fmtNumber(lambda)}</td>
                      <td className="mono">{vector ? `(${vector.join(', ')})` : '零空间退化（几何重数小于代数重数）'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="faint" style={{ marginTop: 10 }}>
              特征向量满足 A·v = λ·v，方向不变、长度缩放 λ 倍。归一化后长度为 1，符号可整体取反。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
