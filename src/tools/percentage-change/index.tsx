import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function PercentageChangeTool() {
  const [from, setFrom] = useState('120')
  const [to, setTo] = useState('150')
  const [periods, setPeriods] = useState('3')
  const toast = useToast()

  const result = useMemo(() => {
    const a = Number(from)
    const b = Number(to)
    const n = Math.round(Number(periods))
    if (!Number.isFinite(a) || !Number.isFinite(b)) return { ok: false as const, error: '请输入有效数值' }
    if (a === 0) return { ok: false as const, error: '基准值不能为 0（除数为零）' }
    const diff = b - a
    const change = (diff / Math.abs(a)) * 100
    const ratio = b / a
    const cagr = n > 0 && b / a > 0 ? (Math.pow(b / a, 1 / n) - 1) * 100 : NaN
    const back = change !== -100 ? (a / b - 1) * -100 : NaN
    const recover = b !== 0 ? ((a - b) / Math.abs(b)) * 100 : NaN
    return {
      ok: true as const,
      diff, change, ratio, cagr, recover,
      backN: back,
      periods: n,
      double: change > 0 ? Math.log(2) / Math.log(ratio) : NaN,
    }
  }, [from, to, periods])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`从 ${from} 变到 ${to}`)
    lines.push(`变化量 ${result.diff > 0 ? '+' : ''}${result.diff.toPrecision(6)}`)
    lines.push(`涨跌幅 ${result.change > 0 ? '+' : ''}${result.change.toFixed(4)}%`)
    lines.push(`倍数 ${result.ratio.toFixed(6)} 倍`)
    if (Number.isFinite(result.cagr)) {
      lines.push(`按 ${result.periods} 期折算的年化（复合）增速 ${result.cagr.toFixed(4)}%`)
    }
    if (Number.isFinite(result.recover)) {
      lines.push(`从 ${to} 回到 ${from} 需要 ${result.recover > 0 ? '涨' : '跌'} ${Math.abs(result.recover).toFixed(2)}%`)
    }
    if (Number.isFinite(result.double) && result.double > 0) {
      lines.push(`按该复合增速，约 ${result.double.toFixed(2)} 期后翻倍`)
    }
    return lines.join('\n')
  }, [result, from, to])

  return (
    <ToolLayout
      title="涨跌幅计算"
      description="算两个数值之间的涨跌幅、倍数、年化（复合）增速，以及跌回去需要涨多少才能回本。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="基准值（原值）">
            <Input value={from} onChange={setFrom} type="number" step={0.01} ariaLabel="基准值" />
          </Field>
          <Field label="现值（新值）">
            <Input value={to} onChange={setTo} type="number" step={0.01} ariaLabel="现值" />
          </Field>
          <Field label="期数" hint="用于折算年化 / 复合增速，如 3 年填 3">
            <Input value={periods} onChange={setPeriods} type="number" min={1} step={1} ariaLabel="期数" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">{result.change > 0 ? '+' : ''}{result.change.toFixed(2)}%</span>
            <span className="chip mono">{result.ratio.toFixed(3)} 倍</span>
            {Number.isFinite(result.cagr) && <span className="chip mono">年化 {result.cagr.toFixed(2)}%</span>}
          </div>
          <table className="data-table">
            <tbody>
              <tr><td>变化量</td><td className="mono">{result.diff.toPrecision(8)}</td></tr>
              <tr><td>涨跌幅</td><td className="mono">{result.change.toFixed(4)}%</td></tr>
              <tr><td>倍数</td><td className="mono">{result.ratio.toFixed(6)}</td></tr>
              <tr><td>年化（复合）增速</td><td className="mono">{Number.isFinite(result.cagr) ? `${result.cagr.toFixed(4)}%` : '—'}</td></tr>
              <tr><td>回本所需幅度</td><td className="mono">{Number.isFinite(result.recover) ? `${result.recover.toFixed(2)}%` : '—'}</td></tr>
              <tr><td>按期数翻倍需要</td><td className="mono">{Number.isFinite(result.double) ? `${result.double.toFixed(2)} 期` : '—'}</td></tr>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>涨跌幅 = (现值 − 原值) / |原值| × 100%，分母取绝对值，所以负基数也能得到直观符号。</li>
          <li>跌 50% 需要涨 100% 才回本：跌幅与回本涨幅不对称，这是「损失厌恶」的数学根源。</li>
          <li>年化按几何平均 (现值/原值)^(1/期数) − 1 计算，不是把总涨幅除以期数。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
