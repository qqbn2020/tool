import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Row {
  name: string
  score: string
  weight: string
}

const num = (s: string) => {
  const v = Number(s)
  return Number.isFinite(v) ? v : NaN
}

export default function WeightedAverageTool() {
  const [mode, setMode] = useState<'weight' | 'credit'>('weight')
  const [rows, setRows] = useState<Row[]>([
    { name: '课程 A', score: '92', weight: '3' },
    { name: '课程 B', score: '85', weight: '2' },
    { name: '课程 C', score: '78', weight: '4' },
  ])
  const toast = useToast()

  const summary = useMemo(() => {
    const valid: { name: string; score: number; weight: number }[] = []
    const bad: number[] = []
    rows.forEach((r, i) => {
      const s = num(r.score)
      const w = mode === 'weight' ? num(r.weight) : num(r.weight)
      if (r.score.trim() === '' && r.weight.trim() === '') return
      if (!Number.isFinite(s) || !Number.isFinite(w) || w < 0) {
        bad.push(i + 1)
        return
      }
      valid.push({ name: r.name.trim() || `第 ${i + 1} 项`, score: s, weight: w })
    })
    const totalW = valid.reduce((a, b) => a + b.weight, 0)
    const totalScore = valid.reduce((a, b) => a + b.score * b.weight, 0)
    const weighted = totalW > 0 ? totalScore / totalW : 0
    const plain = valid.length ? valid.reduce((a, b) => a + b.score, 0) / valid.length : 0
    const items = valid.map(v => ({
      ...v,
      share: totalW > 0 ? v.weight / totalW : 0,
      weighted: totalW > 0 ? (v.score * v.weight) / totalW : 0,
    }))
    return { items, totalW, totalScore, weighted, plain, bad }
  }, [rows, mode])

  const gpa = useMemo(() => {
    // 常见 4.0 制：90+→4.0，85→3.7，82→3.3，78→3.0，75→2.7，72→2.3，68→2.0，64→1.5，60→1.0
    const table: [number, number][] = [
      [90, 4], [85, 3.7], [82, 3.3], [78, 3], [75, 2.7], [72, 2.3], [68, 2], [64, 1.5], [60, 1],
    ]
    const conv = (s: number) => {
      for (const [min, point] of table) if (s >= min) return point
      return 0
    }
    const totalW = summary.items.reduce((a, b) => a + b.weight, 0)
    if (totalW <= 0) return { gpa: 0, points: [] as { name: string; score: number; point: number }[] }
    const points = summary.items.map(i => ({ name: i.name, score: i.score, point: conv(i.score) }))
    const g = points.reduce((a, p, idx) => a + p.point * summary.items[idx].weight, 0) / totalW
    return { gpa: g, points }
  }, [summary])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`模式：${mode === 'weight' ? '按权重' : '按学分'}`)
    lines.push(`有效条目 ${summary.items.length} 项，权重合计 ${summary.totalW}`)
    lines.push('')
    lines.push('明细：')
    for (const i of summary.items) {
      lines.push(
        `  ${i.name}\t分数 ${i.score}\t权重 ${i.weight}\t占比 ${(i.share * 100).toFixed(2)}%\t贡献 ${i.weighted.toFixed(3)}`
      )
    }
    lines.push('')
    lines.push(`加权平均：${summary.weighted.toFixed(2)}`)
    lines.push(`算术平均：${summary.plain.toFixed(2)}`)
    lines.push(`差值：${(summary.weighted - summary.plain).toFixed(2)}`)
    lines.push(`4.0 制 GPA：${gpa.gpa.toFixed(2)}`)
    if (summary.bad.length) lines.push(`第 ${summary.bad.join('、')} 行数据无效，已跳过`)
    return lines.join('\n')
  }, [summary, gpa, mode])

  const update = (idx: number, key: keyof Row, value: string) => {
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, [key]: value } : r)))
  }

  return (
    <ToolLayout title="加权平均计算" description="各项分数乘权重后求平均，同时给出占比、贡献分与 4.0 制 GPA。">
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'weight' | 'credit')}
          options={[
            { value: 'weight', label: '按权重' },
            { value: 'credit', label: '按学分' },
          ]}
        />
      </Panel>

      <Panel
        title="条目"
        action={
          <Button variant="ghost" onClick={() => setRows(prev => [...prev, { name: '', score: '', weight: '1' }])}>
            添加一行
          </Button>
        }
      >
        <div className="stack">
          {rows.map((r, i) => (
            <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <Input value={r.name} onChange={v => update(i, 'name', v)} placeholder="名称" ariaLabel={`名称 ${i + 1}`} />
              <Input value={r.score} onChange={v => update(i, 'score', v)} type="number" placeholder="分数" ariaLabel={`分数 ${i + 1}`} style={{ width: 110 }} />
              <Input value={r.weight} onChange={v => update(i, 'weight', v)} type="number" placeholder={mode === 'weight' ? '权重' : '学分'} ariaLabel={`权重 ${i + 1}`} style={{ width: 110 }} />
              <Button
                variant="ghost"
                onClick={() => setRows(prev => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))}
              >
                删除
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">加权平均 {summary.weighted.toFixed(2)}</span>
          <span className="chip mono">算术平均 {summary.plain.toFixed(2)}</span>
          <span className="chip mono">权重合计 {summary.totalW}</span>
          <span className="chip mono">GPA {gpa.gpa.toFixed(2)}</span>
        </div>
      </Panel>

      <Panel title="明细">
        <table className="data-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>分数</th>
              <th>权重</th>
              <th>占比</th>
              <th>贡献分</th>
              <th>GPA 绩点</th>
            </tr>
          </thead>
          <tbody>
            {summary.items.map((i, idx) => (
              <tr key={`${i.name}-${idx}`}>
                <td>{i.name}</td>
                <td className="mono">{i.score}</td>
                <td className="mono">{i.weight}</td>
                <td className="mono">{(i.share * 100).toFixed(1)}%</td>
                <td className="mono">{i.weighted.toFixed(3)}</td>
                <td className="mono">{gpa.points[idx]?.point.toFixed(1) ?? '-'}</td>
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
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>加权平均 = Σ(分数 × 权重) ÷ Σ权重；权重全为 1 时退化为算术平均。</li>
          <li>权重为 0 的条目仍显示明细，但不影响结果。</li>
          <li>GPA 采用常见 4.0 制分段换算，不同学校换算法不同，可只看权重结果。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
