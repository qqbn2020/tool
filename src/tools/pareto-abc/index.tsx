import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Split = '80/20' | '70/30' | '75/25'

const SPLITS: Record<Split, number> = { '80/20': 0.8, '70/30': 0.7, '75/25': 0.75 }

const parseItems = (text: string) => {
  const out: { name: string; value: number }[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const m = /^(.+?)[\s,，\t]+(-?\d+(?:\.\d+)?)$/.exec(line)
    if (m) out.push({ name: m[1].trim(), value: Number(m[2]) })
    else {
      const v = Number(line)
      if (Number.isFinite(v)) out.push({ name: `项目 ${out.length + 1}`, value: v })
    }
  }
  return out
}

export default function ParetoAbcTool() {
  const [input, setInput] = useState('SKU-A 5200\nSKU-B 3100\nSKU-C 1800\nSKU-D 900\nSKU-E 600\nSKU-F 400\nSKU-G 260\nSKU-H 180\nSKU-I 120\nSKU-J 80')
  const [split, setSplit] = useState<Split>('80/20')
  const toast = useToast()

  const result = useMemo(() => {
    const items = parseItems(input)
    if (!items.length) return { ok: false as const, error: '请按「名称 数值」每行输入一项' }
    const total = items.reduce((a, b) => a + Math.max(0, b.value), 0)
    const sorted = [...items].sort((a, b) => b.value - a.value)
    let acc = 0
    const rows = sorted.map((it, i) => {
      const share = total > 0 ? Math.max(0, it.value) / total : 0
      acc += share
      return { ...it, rank: i + 1, share, cum: acc }
    })
    const threshold = SPLITS[split]
    const aCount = Math.max(1, rows.filter(r => r.cum <= threshold || r.rank === 1).length)
    const bEnd = Math.max(aCount, rows.findIndex(r => r.cum >= 0.95))
    const classified = rows.map(r => ({
      ...r,
      cls: r.rank <= aCount ? 'A' : r.rank <= (bEnd < 0 ? rows.length : bEnd + 1) ? 'B' : 'C',
    }))
    const countShare = { A: 0, B: 0, C: 0 }
    const valueShare = { A: 0, B: 0, C: 0 }
    for (const r of classified) {
      const k = r.cls as 'A' | 'B' | 'C'
      countShare[k] += 1 / classified.length
      valueShare[k] += r.share
    }
    return { ok: true as const, rows: classified, total, aCount, countShare, valueShare, threshold }
  }, [input, split])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`项目数 ${result.rows.length}，合计 ${result.total.toLocaleString()}`)
    lines.push(`A 类阈值：累计占比 ${(result.threshold * 100).toFixed(0)}%，共 ${result.aCount} 项`)
    lines.push('')
    lines.push('排名\t名称\t数值\t占比\t累计\t类别')
    for (const r of result.rows) {
      lines.push(`${r.rank}\t${r.name}\t${r.value}\t${(r.share * 100).toFixed(2)}%\t${(r.cum * 100).toFixed(2)}%\t${r.cls}`)
    }
    lines.push('')
    lines.push('分类汇总：')
    for (const k of ['A', 'B', 'C'] as const) {
      lines.push(`  ${k} 类\t${(result.countShare[k] * 100).toFixed(1)}% 的项目\t贡献 ${(result.valueShare[k] * 100).toFixed(1)}% 的数值`)
    }
    lines.push('')
    lines.push('结论：A 类项目数量少但贡献大，应重点管控（高频盘点、保供应）；C 类可简化流程或按订单采购。')
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout title="帕累托 ABC 分析" description="按数值降序累计占比，自动划分 A/B/C 类，验证二八法则是否成立。">
      <Panel title="分类阈值">
        <Segmented
          value={split}
          onChange={v => setSplit(v as Split)}
          options={[
            { value: '80/20', label: 'A 类 80%' },
            { value: '75/25', label: 'A 类 75%' },
            { value: '70/30', label: 'A 类 70%' },
          ]}
        />
        <div className="faint" style={{ marginTop: 8 }}>B 类取累计到 95% 的项目，其余归 C 类</div>
      </Panel>

      <Panel title="数据">
        <Field label="每行一项：名称 数值" hint="只填数字时自动命名为「项目 N」">
          <TextBox value={input} onChange={setInput} rows={12} />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="汇总">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <span className="chip mono">{result.rows.length} 项</span>
              <span className="chip mono">合计 {result.total.toLocaleString()}</span>
              <span className="chip chip-ok mono">A 类 {result.aCount} 项（{(result.countShare.A * 100).toFixed(1)}%）</span>
              <span className="chip mono">A 类贡献 {(result.valueShare.A * 100).toFixed(1)}%</span>
            </div>
          </Panel>

          <Panel title="帕累托表">
            <table className="data-table">
              <thead><tr><th>排名</th><th>名称</th><th>数值</th><th>占比</th><th>累计</th><th>类别</th></tr></thead>
              <tbody>
                {result.rows.map(r => (
                  <tr key={`${r.name}-${r.rank}`}>
                    <td className="mono">{r.rank}</td>
                    <td>{r.name}</td>
                    <td className="mono">{r.value}</td>
                    <td className="mono">{(r.share * 100).toFixed(2)}%</td>
                    <td className="mono">{(r.cum * 100).toFixed(2)}%</td>
                    <td className="mono">{r.cls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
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
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>帕累托分析的核心是「累计占比」：少数项目往往贡献大部分数值，常见于库存、销售、故障原因。</li>
          <li>A 类重在精细管理，B 类常规管理，C 类简化管理，这与 ABC 库存分类法一致。</li>
          <li>本工具只按数值排序统计，不涉及成本或利润权重，如需加权请先把综合得分算好再输入。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
