import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, TextBox } from '../../shared/components/Controls'

const fmt = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(6)))
}

const differences = (values: number[], depth = 6): number[][] => {
  const rows: number[][] = [values]
  for (let level = 0; level < depth; level++) {
    const previous = rows[rows.length - 1]
    if (previous.length < 2) break
    rows.push(previous.slice(1).map((value, index) => value - previous[index]))
  }
  return rows
}

const constantAt = (row: number[]): number | null => {
  if (row.length === 0) return null
  const first = row[0]
  return row.every((value) => Math.abs(value - first) < 1e-9) ? first : null
}

interface SeqOut {
  error: string
  values: number[]
  rows: string[][]
  labels: string[]
  kind: string[]
  next: string
  nextTerms: string[]
}

export default function SequenceIdTool() {
  const [raw, setRaw] = useState('2, 5, 10, 17, 26, 37')

  const out: SeqOut = useMemo(() => {
    const empty: SeqOut = { error: '', values: [], rows: [], labels: [], kind: [], next: '', nextTerms: [] }
    const values = raw
      .split(/[\s,，、;]+/)
      .filter(Boolean)
      .map(Number)
    if (values.length < 3 || values.some((value) => !Number.isFinite(value))) {
      return { ...empty, error: '请至少输入 3 个数字，用逗号或空格分开' }
    }
    const rows = differences(values)
    const kind: string[] = []
    let next: number | null = null

    const diff = constantAt(rows[1] ?? [])
    if (diff !== null) {
      kind.push(`等差数列（公差 ${fmt(diff)}）`)
      next = values[values.length - 1] + diff
    }

    const ratios = values.slice(1).map((value, index) => (values[index] === 0 ? Number.NaN : value / values[index]))
    const ratio = constantAt(ratios)
    if (ratio !== null && ratios.length > 0 && ratios.every((value) => Number.isFinite(value))) {
      kind.push(`等比数列（公比 ${fmt(ratio)}）`)
      next = next ?? values[values.length - 1] * ratio
    }

    const fib = values.slice(2).every((value, index) => Math.abs(value - (values[index] + values[index + 1])) < 1e-9)
    if (fib) {
      kind.push('斐波那契型（每项 = 前两项之和）')
      next = values[values.length - 1] + values[values.length - 2]
    }

    let polyOrder = diff !== null ? 1 : 0
    for (let level = 2; level < rows.length; level++) {
      const constant = constantAt(rows[level])
      if (constant === null) continue
      kind.push(`${level} 阶差分恒定（值 ${fmt(constant)}）→ ${level} 次多项式规律`)
      if (!fib) polyOrder = level
      break
    }

    const nextTerms: number[] = []
    if (fib) {
      const first = values[values.length - 1] + values[values.length - 2]
      nextTerms.push(first, first + values[values.length - 1])
    } else if (polyOrder > 0) {
      const table = rows.slice(0, polyOrder + 1).map((row) => [...row])
      for (let step = 0; step < 2; step++) {
        for (let level = polyOrder; level >= 0; level--) {
          const row = table[level]
          const last = row[row.length - 1]
          const add = level === polyOrder ? 0 : table[level + 1][table[level + 1].length - 1]
          row.push(last + add)
        }
        nextTerms.push(table[0][table[0].length - 1])
      }
      next = nextTerms[0]
    } else if (ratio !== null && Number.isFinite(ratio)) {
      const first = values[values.length - 1] * ratio
      nextTerms.push(first, first * ratio)
    }
    if (kind.length === 0) kind.push('没找到低阶规律（可能是混合规律、递推或非数列）')
    return {
      ...empty,
      values,
      rows: rows.slice(0, 6).map((row) => row.map(fmt)),
      labels: rows.slice(0, 6).map((_, index) => (index === 0 ? '原数列' : `${index} 阶差分`)),
      kind,
      next: next === null ? '' : fmt(next),
      nextTerms: nextTerms.map(fmt),
    }
  }, [raw])

  return (
    <ToolLayout title="数列识别" description="差分表是最快的找规律办法：某一阶差分成常数，就是那阶多项式">
      <Panel title="数列">
        <Field label="用逗号或空格分隔" hint="至少 3 项">
          <TextBox value={raw} onChange={setRaw} rows={2} placeholder="2, 5, 10, 17, 26" />
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法分析">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="判断">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 150 }}>规律</td>
                  <td>{out.kind.join('；')}</td>
                </tr>
                <tr>
                  <td>下一项</td>
                  <td className="mono">{out.next || '无法可靠外推'}</td>
                </tr>
                <tr>
                  <td>再往后两项</td>
                  <td className="mono">{out.nextTerms.join(', ') || '—'}</td>
                </tr>
                <tr>
                  <td>项数</td>
                  <td className="mono">{out.values.length}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="差分表">
            <table className="data-table">
              <tbody>
                {out.rows.map((row, index) => (
                  <tr key={index}>
                    <td className="faint" style={{ width: 120 }}>{out.labels[index]}</td>
                    <td className="mono" style={{ wordBreak: 'break-all' }}>{row.join('  ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              外推只对真正的低阶多项式可靠：项数太少时任意数列都能拟合出一个多项式，别拿它当万能规律。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
