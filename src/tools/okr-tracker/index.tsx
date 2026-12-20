import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Kr { name: string; current: number; target: number; weight: number }

const parse = (text: string): Kr[] | null => {
  const rows: Kr[] = []
  for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    const parts = line.split(/[,，\t]/).map(s => s.trim())
    if (parts.length < 3) return null
    const current = Number(parts[1])
    const target = Number(parts[2])
    const weight = parts[3] ? Number(parts[3]) : 1
    if (![current, target, weight].every(Number.isFinite)) return null
    if (weight <= 0) return null
    rows.push({ name: parts[0], current, target, weight })
  }
  return rows.length > 0 ? rows : null
}

export default function OkrTrackerTool() {
  const [objective, setObjective] = useState('把工具站做到 500 个可用工具')
  const [krs, setKrs] = useState('新增工具数量, 480, 500, 2\n月度活跃访问, 8200, 20000, 1\nSEO 落地页收录, 300, 500, 1')
  const toast = useToast()

  const result = useMemo(() => {
    const list = parse(krs)
    if (!list) return { ok: false as const, error: '每行格式：关键结果, 当前值, 目标值, 权重（可省略，默认 1）' }
    const totalWeight = list.reduce((sum, k) => sum + k.weight, 0)
    const scored = list.map(k => {
      const progress = k.target === 0 ? 0 : Math.max(0, Math.min(1, k.current / k.target))
      return { ...k, progress, score: progress * (k.weight / totalWeight) }
    })
    const overall = scored.reduce((sum, k) => sum + k.score, 0)
    return { ok: true as const, scored, overall, totalWeight }
  }, [krs])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`O：${objective}`)
    lines.push(`总体完成度：${(result.overall * 100).toFixed(1)}%`)
    lines.push('')
    for (const k of result.scored) {
      lines.push(`KR：${k.name}  当前 ${k.current} / 目标 ${k.target}  进度 ${(k.progress * 100).toFixed(1)}%  权重 ${k.weight}`)
    }
    lines.push('')
    const weakest = result.scored.reduce((a, b) => (a.progress < b.progress ? a : b))
    lines.push(`最短板：${weakest.name}（${(weakest.progress * 100).toFixed(1)}%），应优先投入资源。`)
    lines.push(`满分 KR 数量：${result.scored.filter(k => k.progress >= 1).length} / ${result.scored.length}`)
    return lines.join('\n')
  }, [result, objective])

  return (
    <ToolLayout
      title="OKR 进度跟踪"
      description="记录一个目标与多条关键结果，按权重计算总体完成度，识别最短板。"
    >
      <Panel title="目标 O">
        <Field label="目标描述">
          <Input value={objective} onChange={setObjective} ariaLabel="目标" />
        </Field>
      </Panel>

      <Panel title="关键结果 KR（每行一条）">
        <Field label="格式：名称, 当前值, 目标值, 权重">
          <TextBox value={krs} onChange={setKrs} rows={6} placeholder="新增工具数量, 480, 500, 2" />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="进度">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{(result.overall * 100).toFixed(1)}%</span>
            <span className="chip mono">{result.scored.length} 条 KR</span>
            <span className="chip mono">权重合计 {result.totalWeight}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>KR</th><th>当前 / 目标</th><th>进度</th><th>加权</th></tr>
            </thead>
            <tbody>
              {result.scored.map(k => (
                <tr key={k.name}>
                  <td>{k.name}</td>
                  <td className="mono">{k.current} / {k.target}</td>
                  <td className="mono">{(k.progress * 100).toFixed(1)}%</td>
                  <td className="mono">{(k.score * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="汇报文本"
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>完成度 = Σ(每条 KR 进度 × 权重占比)，进度按当前值/目标值封顶 100%。</li>
          <li>反向指标（如故障数、成本）请先转成正向口径再录入，例如「可用率」而非「宕机时长」。</li>
          <li>OKR 建议每季度 1 个 O + 3–5 条 KR，完成度 60–70% 属正常区间，全绿往往说明目标定低了。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
