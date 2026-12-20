import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const fonts: Array<{ key: string; label: string; ratio: number }> = [
  { key: 'tight', label: '紧凑 1.2', ratio: 1.2 },
  { key: 'normal', label: '常规 1.5', ratio: 1.5 },
  { key: 'loose', label: '宽松 1.7', ratio: 1.7 },
  { key: 'double', label: '双倍 2.0', ratio: 2 },
]

export default function LineHeightCalcTool() {
  const [fontSize, setFontSize] = useState('16')
  const [ratio, setRatio] = useState('1.5')
  const [grid, setGrid] = useState('8')
  const [paragraphs, setParagraphs] = useState('3')
  const [units, setUnits] = useState<'px' | 'rem'>('px')
  const toast = useToast()

  const result = useMemo(() => {
    const fs = Number(fontSize)
    const r = Number(ratio)
    const g = Number(grid)
    const pc = Math.max(1, Math.round(Number(paragraphs)))
    if (!Number.isFinite(fs) || fs <= 0) return { ok: false as const, error: '字号需大于 0' }
    if (!Number.isFinite(r) || r <= 0) return { ok: false as const, error: '行高比需大于 0' }
    const lh = fs * r
    const gridSnap = Number.isFinite(g) && g > 0 ? Math.round(lh / g) * g : lh
    const linesPerGrid = Number.isFinite(g) && g > 0 ? gridSnap / g : 0
    const paraGap = Number.isFinite(g) && g > 0 ? g * 2 : lh
    const linesPerPage = 800 / lh
    const optionRows = fonts.map(f => ({ label: f.label, lh: fs * f.ratio, snapped: Number.isFinite(g) && g > 0 ? Math.round((fs * f.ratio) / g) * g : fs * f.ratio }))
    return {
      ok: true as const,
      lh, gridSnap, linesPerGrid, paraGap, linesPerPage,
      blockHeight: (pc - 1) * paraGap + lh,
      optionRows,
      gap: Number.isFinite(g) && g > 0 ? g : 0,
    }
  }, [fontSize, ratio, grid, paragraphs])

  const fmt = (v: number) => (units === 'rem' ? `${(v / 16).toFixed(3)}rem` : `${Math.round(v * 100) / 100}px`)

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`基础字号 ${fontSize}px，行高比 ${ratio} → 行高 ${result.lh.toFixed(2)}px（${(result.lh / 16).toFixed(3)}rem）`)
    if (result.gap > 0) {
      lines.push(`对齐 ${result.gap}px 基线网格：行高取 ${result.gridSnap}px（${result.linesPerGrid} 个网格）`)
      lines.push(`段间距建议 ${result.paraGap}px（${result.paraGap / result.gap} 个网格）`)
    }
    lines.push('')
    lines.push(`CSS：font-size: ${fontSize}px; line-height: ${(result.lh / Number(fontSize)).toFixed(2)};`)
    lines.push(`三段落总高约 ${result.blockHeight.toFixed(0)}px`)
    lines.push(`800px 视口约显示 ${result.linesPerPage.toFixed(1)} 行`)
    lines.push('')
    lines.push('常见行高比对照：')
    for (const o of result.optionRows) lines.push(`  ${o.label}\t行高 ${o.lh.toFixed(2)}px\t对齐后 ${o.snapped}px`)
    return lines.join('\n')
  }, [result, fontSize, ratio, units])

  return (
    <ToolLayout
      title="行高与垂直节奏"
      description="按字号与行高比算行高，并对齐 8px / 4px 基线网格，给出段间距与 CSS 片段。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="基础字号（px）">
            <Input value={fontSize} onChange={setFontSize} type="number" step={1} ariaLabel="字号" />
          </Field>
          <Field label="行高比" hint="正文常用 1.5–1.7">
            <Input value={ratio} onChange={setRatio} type="number" step={0.05} ariaLabel="行高比" />
          </Field>
          <Field label="基线网格（px）" hint="常用 4 或 8">
            <Input value={grid} onChange={setGrid} type="number" step={1} ariaLabel="网格" />
          </Field>
          <Field label="段落数">
            <Input value={paragraphs} onChange={setParagraphs} type="number" min={1} step={1} ariaLabel="段落数" />
          </Field>
          <Field label="输出单位">
            <Select
              value={units}
              onChange={value => setUnits(value as 'px' | 'rem')}
              options={[
                { value: 'px', label: 'px' },
                { value: 'rem', label: 'rem（16px 基准）' },
              ]}
              ariaLabel="输出单位"
            />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="chip chip-ok mono">行高 {fmt(result.lh)}</span>
            <span className="chip mono">网格对齐 {fmt(result.gridSnap)}</span>
            <span className="chip mono">段间距 {fmt(result.paraGap)}</span>
          </div>
          <table className="data-table">
            <thead><tr><th>行高比</th><th>原始行高</th><th>对齐网格后</th></tr></thead>
            <tbody>
              {result.optionRows.map(o => (
                <tr key={o.label}>
                  <td>{o.label}</td>
                  <td className="mono">{fmt(o.lh)}</td>
                  <td className="mono">{fmt(o.snapped)}</td>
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
          <li>行高不建议用固定 px 写死，用无单位倍数（`line-height: 1.5`）能随字号与子元素继承。</li>
          <li>8px 网格让行高、间距、组件高度都能整数对齐，视觉节奏更稳，也是主流设计系统默认做法。</li>
          <li>中文行高要略大于英文：中文没有升降部，1.6–1.75 比 1.4 更透气。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
