import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Row {
  name: string
  prob: string
  value: string
}

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) ? v : NaN
}

export default function ExpectedValueTool() {
  const [rows, setRows] = useState<Row[]>([
    { name: '一等奖', prob: '0.0001', value: '10000' },
    { name: '二等奖', prob: '0.001', value: '1000' },
    { name: '谢谢参与', prob: '0.9989', value: '0' },
  ])
  const [normalize, setNormalize] = useState(false)
  const toast = useToast()

  const data = useMemo(() => {
    const valid = rows
      .map((r, i) => ({ name: r.name.trim() || `结果 ${i + 1}`, p: num(r.prob), v: num(r.value) }))
      .filter((r, i) => (rows[i].prob.trim() !== '' || rows[i].value.trim() !== '') && Number.isFinite(r.p) && Number.isFinite(r.v))
    const rawSum = valid.reduce((a, b) => a + b.p, 0)
    const sum = rawSum
    const scale = normalize && sum > 0 ? 1 / sum : 1
    const items = valid.map(r => ({ ...r, p: r.p * scale, contribution: r.p * scale * r.v }))
    const ev = items.reduce((a, b) => a + b.contribution, 0)
    const variance = items.reduce((a, b) => a + b.p * (b.v - ev) ** 2, 0)
    const sd = Math.sqrt(Math.max(0, variance))
    const lossProb = items.filter(r => r.v < 0).reduce((a, b) => a + b.p, 0)
    return { items, rawSum, ev, variance, sd, lossProb, scale }
  }, [rows, normalize])

  const text = useMemo(() => {
    if (!data.items.length) return '请至少填写一行有效的概率与取值'
    const lines: string[] = []
    lines.push(`期望值 E = Σ(p × v) = ${data.ev.toFixed(4)}`)
    lines.push(`方差 Var = ${data.variance.toFixed(4)}`)
    lines.push(`标准差 σ = ${data.sd.toFixed(4)}`)
    lines.push(`概率合计 ${(data.rawSum * 100).toFixed(2)}%${data.scale !== 1 ? '（已归一化）' : ''}`)
    if (data.items.some(r => r.v < 0)) lines.push(`亏损概率 ${(data.lossProb * 100).toFixed(2)}%`)
    lines.push('')
    lines.push('逐项贡献：')
    for (const r of data.items) {
      lines.push(`  ${r.name}\tp=${(r.p * 100).toFixed(4)}%\tv=${r.v}\t贡献 ${r.contribution.toFixed(4)}`)
    }
    lines.push('')
    if (data.ev > 0) lines.push('结论：长期重复进行的平均收益为正，期望每次约赚 ' + data.ev.toFixed(2))
    else if (data.ev < 0) lines.push('结论：长期重复进行的平均收益为负，期望每次约亏 ' + Math.abs(data.ev).toFixed(2))
    else lines.push('结论：期望为 0，属于公平赌局')
    return lines.join('\n')
  }, [data])

  const update = (i: number, key: keyof Row, value: string) =>
    setRows(prev => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)))

  return (
    <ToolLayout title="期望值计算" description="按各结果的概率与取值计算期望、方差、标准差，并给出长期收益结论。">
      <Panel
        title="结果与概率"
        action={
          <Button variant="ghost" onClick={() => setRows(prev => [...prev, { name: '', prob: '', value: '' }])}>
            添加一行
          </Button>
        }
      >
        <div className="stack">
          {rows.map((r, i) => (
            <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <Input value={r.name} onChange={v => update(i, 'name', v)} placeholder="结果名称" ariaLabel={`名称 ${i + 1}`} />
              <Input value={r.prob} onChange={v => update(i, 'prob', v)} type="number" step={0.0001} placeholder="概率（0-1）" ariaLabel={`概率 ${i + 1}`} style={{ width: 140 }} />
              <Input value={r.value} onChange={v => update(i, 'value', v)} type="number" placeholder="取值（可负）" ariaLabel={`取值 ${i + 1}`} style={{ width: 140 }} />
              <Button variant="ghost" onClick={() => setRows(prev => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))}>
                删除
              </Button>
            </div>
          ))}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant={normalize ? 'primary' : 'ghost'} onClick={() => setNormalize(v => !v)}>
            自动归一化概率：{normalize ? '开' : '关'}
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              setRows([
                { name: '1 点', prob: '0.1667', value: '1' },
                { name: '2 点', prob: '0.1667', value: '2' },
                { name: '3 点', prob: '0.1667', value: '3' },
                { name: '4 点', prob: '0.1667', value: '4' },
                { name: '5 点', prob: '0.1667', value: '5' },
                { name: '6 点', prob: '0.1667', value: '6' },
              ])
            }
          >
            示例：单颗骰子
          </Button>
        </div>
        {Math.abs(data.rawSum - 1) > 1e-6 && !normalize && data.items.length > 0 && (
          <div style={{ marginTop: 8, color: 'var(--warning)' }}>
            概率合计为 {(data.rawSum * 100).toFixed(2)}%，不等于 100%，可打开归一化或检查输入。
          </div>
        )}
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">E = {data.ev.toFixed(4)}</span>
          <span className="chip mono">Var = {data.variance.toFixed(4)}</span>
          <span className="chip mono">σ = {data.sd.toFixed(4)}</span>
          <span className="chip mono">Σp = {(data.rawSum * 100).toFixed(2)}%</span>
        </div>
      </Panel>

      <Panel title="逐项贡献">
        <table className="data-table">
          <thead><tr><th>结果</th><th>概率</th><th>取值</th><th>p × v</th></tr></thead>
          <tbody>
            {data.items.map((r, i) => (
              <tr key={`${r.name}-${i}`}>
                <td>{r.name}</td>
                <td className="mono">{(r.p * 100).toFixed(3)}%</td>
                <td className="mono">{r.v}</td>
                <td className="mono">{r.contribution.toFixed(4)}</td>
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>期望值 E = Σ(概率 × 取值)，是长期重复试验的平均结果，不代表某一次的实际输赢。</li>
          <li>方差越大说明结果波动越大；彩票这类「小概率大额」的分布，期望可能为正但方差极高。</li>
          <li>只有概率合计为 100% 时期望才有意义，工具会自动提示并支持一键归一化。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
