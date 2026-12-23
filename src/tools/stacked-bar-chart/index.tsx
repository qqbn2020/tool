import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

const PALETTE = ['#0ea5e9', '#6366f1', '#14b8a6', '#f59e0b', '#ef4444', '#a855f7', '#64748b', '#84cc16']

const SAMPLE = [
  '季度, 线上直营, 电商平台, 渠道分销, 企业客户',
  'Q1, 320, 210, 140, 90',
  'Q2, 360, 240, 120, 130',
  'Q3, 410, 260, 160, 150',
  'Q4, 480, 300, 130, 210',
].join('\n')

const fmt = (value: number) => (Math.abs(value) >= 10000 ? `${(value / 10000).toFixed(1)}万` : String(Math.round(value * 10) / 10))

export default function StackedBarChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('分渠道收入构成')
  const [mode, setMode] = useState('value')
  const [showValue, setShowValue] = useState('auto')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const errors: string[] = []
    if (lines.length < 2) return { series: [] as string[], rows: [] as Array<{ label: string; values: number[] }>, errors: ['至少需要一行表头和一行数据'] }

    const header = lines[0].split(/[,，\t|]+/).map((cell) => cell.trim())
    const series = header.slice(1)
    if (series.length === 0) errors.push('表头第一列是项目名，后面每列是一个系列')

    const rows = lines.slice(1).map((line, index) => {
      const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
      const values = cells.slice(1).map((cell) => Number(cell.replace(/[^\d.-]/g, '')) || 0)
      if (values.length !== series.length) {
        errors.push(`第 ${index + 2} 行有 ${values.length} 个数值，表头有 ${series.length} 个系列`)
      }
      return { label: cells[0], values }
    })
    return { series, rows, errors }
  }, [text])

  const build = () => {
    const { series, rows } = parsed
    if (rows.length === 0 || series.length === 0) {
      setSvg('')
      return
    }
    const padding = 34
    const labelW = 150
    const chartW = 720
    const rowH = 42
    const rowGap = 26
    const top = 92
    const width = padding * 2 + labelW + chartW + 70
    const height = top + rows.length * (rowH + rowGap) + 74

    const totals = rows.map((row) => row.values.reduce((sum, value) => sum + value, 0))
    const max = mode === 'percent' ? 100 : Math.max(...totals, 1)

    const scale = (value: number) => (value / max) * chartW

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 14}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    // 轴刻度
    for (let i = 0; i <= 4; i++) {
      const value = (max / 4) * i
      const x = padding + labelW + scale(value)
      parts.push(`<line x1="${x}" y1="${top - 18}" x2="${x}" y2="${top + rows.length * (rowH + rowGap) - rowGap + 6}" stroke="#eef2f7" stroke-width="1"/>`)
      parts.push(`<text x="${x}" y="${top - 26}" font-size="10" fill="#94a3b8" text-anchor="middle">${mode === 'percent' ? `${Math.round(value)}%` : fmt(value)}</text>`)
    }

    rows.forEach((row, rowIndex) => {
      const y = top + rowIndex * (rowH + rowGap)
      const total = totals[rowIndex]
      parts.push(`<text x="${padding + labelW - 12}" y="${y + rowH / 2 + 5}" font-size="12.5" fill="#0f172a" text-anchor="end">${escapeXml(row.label)}</text>`)

      let cursor = padding + labelW
      row.values.forEach((value, seriesIndex) => {
        const normalized = mode === 'percent' ? (total > 0 ? (value / total) * 100 : 0) : value
        const segW = Math.max(0, scale(normalized))
        if (segW > 0) {
          const color = PALETTE[seriesIndex % PALETTE.length]
          parts.push(`<rect x="${cursor.toFixed(1)}" y="${y}" width="${segW.toFixed(1)}" height="${rowH}" fill="${color}"/>`)
          const label = mode === 'percent' ? `${((value / (total || 1)) * 100).toFixed(1)}%` : fmt(value)
          if (showValue === 'on' && segW > 46) {
            parts.push(`<text x="${(cursor + segW / 2).toFixed(1)}" y="${y + rowH / 2 + 5}" font-size="11" fill="#ffffff" text-anchor="middle">${escapeXml(label)}</text>`)
          }
        }
        cursor += segW
      })

      if (showValue === 'on') {
        const totalLabel = mode === 'percent' ? '100%' : fmt(total)
        parts.push(`<text x="${(padding + labelW + chartW + 10).toFixed(1)}" y="${y + rowH / 2 + 5}" font-size="11" fill="#64748b">${totalLabel}</text>`)
      }
    })

    // 图例
    let legendX = padding
    series.forEach((name, index) => {
      const color = PALETTE[index % PALETTE.length]
      parts.push(`<rect x="${legendX}" y="${height - 40}" width="11" height="11" rx="2" fill="${color}"/>`)
      parts.push(`<text x="${legendX + 16}" y="${height - 31}" font-size="11" fill="#475569">${escapeXml(name)}</text>`)
      legendX += 22 + name.length * 12
    })

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="堆叠条形图生成器" description="第一行写系列名，后面每行一个项目，横向堆叠显示构成">
      <Panel title="数据" action={<span className="chip">{parsed.rows.length} 行 · {parsed.series.length} 系列</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="季度, 线上, 线下" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          第一行是表头：项目名 + 各系列名；后面每行一个项目，数值列数要和表头一致
        </div>
        {parsed.errors.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>
            {parsed.errors.slice(0, 4).map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
      </Panel>

      <Panel title="样式">
        <div className="grid2">
          <Field label="图表标题">
            <Input value={title} onChange={setTitle} placeholder="分渠道收入构成" />
          </Field>
          <Field label="数值模式">
            <Select
              value={mode}
              onChange={setMode}
              options={[
                { value: 'value', label: '绝对值堆叠' },
                { value: 'percent', label: '百分比堆叠（100%）' },
              ]}
            />
          </Field>
          <Field label="数值标签">
            <Select
              value={showValue}
              onChange={setShowValue}
              options={[
                { value: 'on', label: '显示分段值与合计' },
                { value: 'auto', label: '不显示' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.rows.length === 0}>生成条形图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'stacked-bar.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'stacked-bar.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="堆叠条形图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成条形图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>横向排布，分类名再长也不会被压扁，这点比竖向柱状图友好。</li>
          <li>百分比模式按每行自身合计归一，适合看结构变化而不是绝对量。</li>
          <li>分段太窄时不画文字标签，避免糊成一团。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
