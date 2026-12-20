import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const prob = (n: number, days = 365) => {
  if (n <= 1) return 0
  let p = 1
  for (let i = 1; i < n; i++) p *= 1 - i / days
  return 1 - p
}

export default function BirthdayParadoxTool() {
  const [n, setN] = useState('30')
  const [days, setDays] = useState('365')
  const toast = useToast()

  const result = useMemo(() => {
    const count = Math.round(Number(n))
    const d = Math.round(Number(days))
    if (!Number.isFinite(count) || count < 1 || count > 200) return { ok: false as const, error: '人数需在 1–200 之间' }
    if (!Number.isFinite(d) || d < 2) return { ok: false as const, error: '可选天数需 ≥ 2' }
    const rows = [5, 10, 15, 20, 23, 30, 40, 50, 60, 70, 80, 100]
      .filter(x => x <= 200)
      .map(x => ({ n: x, p: prob(x, d) }))
    let half = 1
    while (half <= 200 && prob(half, d) < 0.5) half++
    let almost = 1
    while (almost <= 200 && prob(almost, d) < 0.99) almost++
    return { ok: true as const, none: prob(count, d), rows, half, almost, count, d }
  }, [n, days])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`${result.count} 人中至少两人生日相同的概率 = ${(result.none * 100).toFixed(2)}%`)
    lines.push(`也就是「没有任何两人同生日」的概率 = ${((1 - result.none) * 100).toFixed(2)}%`)
    lines.push('')
    lines.push(`达到 50% 概率只需 ${result.half} 人，达到 99% 需要 ${result.almost} 人。`)
    lines.push('')
    lines.push('人数 → 概率')
    for (const r of result.rows) lines.push(`  ${r.n} 人\t${(r.p * 100).toFixed(2)}%`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="生日悖论概率"
      description="算 n 个人里至少两人生日相同的概率，验证「23 人就有 50% 概率」这个反直觉结论。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="人数 n">
            <Input value={n} onChange={setN} type="number" min={1} max={200} step={1} ariaLabel="人数" />
          </Field>
          <Field label="一年天数" hint="平年 365，闰年口径 366；也可试 12（月份）">
            <Input value={days} onChange={setDays} type="number" min={2} step={1} ariaLabel="天数" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{(result.none * 100).toFixed(2)}%</span>
            <span className="chip mono">50% 需 {result.half} 人</span>
            <span className="chip mono">99% 需 {result.almost} 人</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead><tr><th>人数</th><th>至少两人生日相同</th></tr></thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.n}>
                  <td className="mono">{r.n}</td>
                  <td className="mono">{(r.p * 100).toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>公式：P = 1 − ∏(1 − i/d)，i 从 1 到 n−1，d 为一年的天数。</li>
          <li>人数增长带来的配对数是 O(n²)，所以概率涨得远快于直觉。</li>
          <li>同一天生日在一年中的分布并不均匀（节假日出生率偏高），真实概率会比理论值略高。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
