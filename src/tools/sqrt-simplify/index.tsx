import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const factorize = (n: number) => {
  const out: [number, number][] = []
  let x = n
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) {
      let e = 0
      while (x % d === 0) {
        x /= d
        e++
      }
      out.push([d, e])
    }
  }
  if (x > 1) out.push([x, 1])
  return out
}

export default function SqrtSimplifyTool() {
  const [nText, setNText] = useState('72')
  const [denText, setDenText] = useState('')
  const toast = useToast()

  const n = Math.floor(Number(nText))

  const result = useMemo(() => {
    if (!Number.isFinite(n) || n < 0) return { ok: false as const, error: '请输入非负整数' }
    const factors = n === 0 || n === 1 ? [] : factorize(n)
    let outside = 1
    let inside = 1
    const detail: string[] = []
    for (const [p, e] of factors) {
      const squares = Math.floor(e / 2)
      if (squares > 0) {
        outside *= p ** squares
        detail.push(`${p}^${e} → ${p}^${squares} 移到根号外`)
      }
      if (e % 2 === 1) inside *= p
      if (e % 2 === 0 && squares === 0) detail.push(`${p}^${e} 留在根号内`)
    }
    return {
      ok: true as const,
      factors,
      outside,
      inside,
      approximate: Math.sqrt(n),
      simplified: (n === 0 || n === 1) ? String(n) : inside === 1 ? String(outside) : outside === 1 ? `√${inside}` : `${outside}√${inside}`,
      detail,
    }
  }, [n])

  const rationalize = useMemo(() => {
    const d = Math.floor(Number(denText))
    if (!Number.isFinite(d) || d <= 0 || !result.ok) return null
    // 1/√d = √d/d
    const f = factorize(d)
    let outside = 1
    let inside = 1
    for (const [p, e] of f) {
      const sq = Math.floor(e / 2)
      if (sq > 0) outside *= p ** sq
      if (e % 2 === 1) inside *= p
    }
    const insideText = inside === 1 ? `${outside}` : outside === 1 ? `√${inside}` : `${outside}√${inside}`
    return { text: `${insideText} / ${d}`, approx: Math.sqrt(d) / d }
  }, [denText, result])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`√${n} = ${result.simplified}`)
    lines.push(`小数近似：${result.approximate.toFixed(8)}`)
    lines.push(`根号外系数 ${result.outside}，根号内 ${result.inside}`)
    lines.push('')
    lines.push('质因数分解：')
    if (!result.factors.length) lines.push(`  ${n} 无质因数（0 或 1）`)
    else result.factors.forEach(([p, e]) => lines.push(`  ${p}^${e}`))
    if (result.detail.length) {
      lines.push('')
      lines.push('化简过程：')
      result.detail.forEach(d => lines.push(`  ${d}`))
    }
    if (rationalize) {
      lines.push('')
      lines.push(`分母有理化：1 / √${denText} = ${rationalize.text} ≈ ${rationalize.approx.toFixed(8)}`)
    }
    return lines.join('\n')
  }, [result, rationalize, denText, n])

  return (
    <ToolLayout title="平方根化简" description="把 √n 化成 a√b 最简根式，附质因数分解、小数近似与分母有理化。">
      <Panel title="输入">
        <div className="grid2">
          <Field label="根号内的整数 n" hint="支持到 10^12 量级">
            <Input value={nText} onChange={setNText} type="number" min={0} step={1} ariaLabel="n" />
          </Field>
          <Field label="分母有理化（可选）" hint="填 d 则计算 1 / √d">
            <Input value={denText} onChange={setDenText} type="number" min={1} step={1} placeholder="例如 8" ariaLabel="分母" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">√{n} = {result.simplified}</span>
            <span className="chip mono">{result.approximate.toFixed(8)}</span>
            <span className="chip mono">系数 {result.outside} · 根内 {result.inside}</span>
            {rationalize && <span className="chip mono">1/√{denText} = {rationalize.text}</span>}
          </div>
        </Panel>
      )}

      {result.ok && result.factors.length > 0 && (
        <Panel title="质因数分解">
          <table className="data-table">
            <thead><tr><th>质因数</th><th>指数</th><th>能否移出</th></tr></thead>
            <tbody>
              {result.factors.map(([p, e]) => (
                <tr key={p}>
                  <td className="mono">{p}</td>
                  <td className="mono">{e}</td>
                  <td className="faint">{Math.floor(e / 2) > 0 ? `可移出 ${p}^${Math.floor(e / 2)}` : '留在根号内'}</td>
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>原理是把质因数按指数成对分：指数每满 2 就把一个因数提到根号外，剩下的留在根号内。</li>
          <li>√72 = √(2³ × 3²) = 2 × 3 × √2 = 6√2，可在上面的分解表逐项核对。</li>
          <li>1/√d 有理化后是 √d / d，工具按同一套分解算出最简形式。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
