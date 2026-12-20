import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

export default function RatioSimplifyTool() {
  const [ratios, setRatios] = useState('3:4\n16:9\n0.5:0.25:1')
  const [total, setTotal] = useState('1000')
  const [scale, setScale] = useState('2')
  const toast = useToast()

  const rows = useMemo(() => {
    const list: Array<{ source: string; ok: boolean; simp: string; parts: string; decimal: string; scaleText: string; share: string }> = []
    const amount = Number(total)
    const k = Number(scale)
    for (const line of ratios.split('\n').map(l => l.trim()).filter(Boolean)) {
      const parts = line.split(/[:：/]/).map(p => p.trim()).filter(Boolean)
      const nums = parts.map(Number)
      if (nums.length < 2 || nums.some(n => !Number.isFinite(n))) {
        list.push({ source: line, ok: false, simp: '无法解析', parts: '', decimal: '', scaleText: '', share: '' })
        continue
      }
      const decimals = nums.map(n => {
        const s = String(n)
        const dot = s.indexOf('.')
        return dot < 0 ? 0 : s.length - dot - 1
      })
      const maxDec = Math.max(...decimals)
      const ints = nums.map(n => Math.round(n * Math.pow(10, maxDec)))
      const g = ints.reduce((acc, cur) => gcd(acc, cur), ints[0]) || 1
      const simp = ints.map(n => n / g)
      const sum = nums.reduce((a, b) => a + b, 0)
      const shares = nums.map(n => (sum === 0 ? 0 : (n / sum) * (Number.isFinite(amount) ? amount : 0)))
      list.push({
        source: line,
        ok: true,
        simp: simp.join(' : '),
        parts: simp.map(n => `${n}`).join(' / '),
        decimal: nums.map(n => (sum === 0 ? 0 : n / sum).toFixed(4)).join(' / '),
        scaleText: Number.isFinite(k) && k > 0 ? simp.map(n => (n * k).toFixed(2)).join(' / ') : '—',
        share: shares.map(s => s.toFixed(2)).join(' / '),
      })
    }
    return list
  }, [ratios, total, scale])

  const text = useMemo(() => {
    if (rows.length === 0) return '请输入至少一组比例'
    const lines: string[] = []
    for (const r of rows) {
      if (!r.ok) {
        lines.push(`${r.source}\t无法解析（请用冒号分隔两个以上数字）`)
        continue
      }
      lines.push(`${r.source}\t→ 最简比 ${r.simp}`)
      lines.push(`\t占比 ${r.decimal}`)
      if (Number.isFinite(Number(total))) lines.push(`\t按总量 ${total} 分配 ${r.share}`)
      if (Number.isFinite(Number(scale))) lines.push(`\t放大 ${scale} 倍 ${r.scaleText}`)
    }
    return lines.join('\n')
  }, [rows, total, scale])

  return (
    <ToolLayout
      title="比例化简"
      description="把 3:4、0.5:0.25:1 这类比例化成最简整数比，并按比例分配总量或整体放大。"
    >
      <Panel title="输入">
        <Field label="比例（每行一组，用冒号分隔）" hint="支持小数与多组，如 0.5:0.25:1">
          <TextBox value={ratios} onChange={setRatios} rows={4} placeholder="3:4" />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="按比例分配的总量">
            <Input value={total} onChange={setTotal} type="number" step={1} ariaLabel="总量" />
          </Field>
          <Field label="放大倍数" hint="配方缩放用">
            <Input value={scale} onChange={setScale} type="number" step={0.5} ariaLabel="放大倍数" />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <thead>
            <tr><th>原始</th><th>最简比</th><th>占比</th><th>按总量分配</th><th>放大后</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.source}-${i}`}>
                <td className="faint">{r.source}</td>
                <td className="mono">{r.simp}</td>
                <td className="mono">{r.decimal || '—'}</td>
                <td className="mono">{r.share || '—'}</td>
                <td className="mono">{r.scaleText || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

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
          <li>小数比例先整体乘 10 的最高次幂转成整数，再除以最大公约数得到最简整数比。</li>
          <li>3:4 与 16:9 不能直接互转，画面比例要看具体宽高（1920×1080 是 16:9，不是 3:4）。</li>
          <li>配方换算按「取最小项为 1」或固定总量缩放时，注意保留一位小数即可，避免过度精确的假精度。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
