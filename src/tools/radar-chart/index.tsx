import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Series {
  name: string
  values: number[]
}

const PALETTE = ['#2563eb', '#f97316', '#16a34a', '#db2777', '#0891b2', '#a855f7']

const SAMPLE = [
  '供应商 A, 8, 7, 6, 9, 5',
  '供应商 B, 6, 9, 7, 7, 8',
].join('\n')

export default function RadarChartTool() {
  const [dims, setDims] = useState('价格, 性能, 交付速度, 技术支持, 生态兼容')
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('供应商能力对比')
  const [maxValue, setMaxValue] = useState('auto')
  const [fill, setFill] = useState('0.18')
  const [svg, setSvg] = useState('')

  const axisNames = useMemo(
    () => dims.split(/[,，、]+/).map((item) => item.trim()).filter(Boolean),
    [dims],
  )

  const parsed = useMemo(() => {
    const series: Series[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
        if (cells.length < 2) {
          errors.push(`第 ${index + 1} 行缺少数值：${line}`)
          return
        }
        const values = cells.slice(1).map((cell) => Number(cell.replace(/[^\d.-]/g, '')))
        if (values.some((value) => !Number.isFinite(value))) {
          errors.push(`第 ${index + 1} 行有非数字：${line}`)
          return
        }
        series.push({ name: cells[0], values })
      })
    return { series, errors }
  }, [text])

  const mismatch = parsed.series.find((item) => item.values.length !== axisNames.length)

  const build = () => {
    const count = axisNames.length
    if (count < 3 || parsed.series.length === 0 || mismatch) {
      setSvg('')
      return
    }
    const maxData = Math.max(...parsed.series.flatMap((item) => item.values), 1)
    const max = maxValue === 'auto' ? Math.ceil(maxData / 2) * 2 : Math.max(1, Number(maxValue) || maxData)

    const centerX = 430
    const centerY = 340
    const radius = 230
    const padding = 30
    const width = 860
    const height = 660
    const rings = 4

    const angleOf = (index: number) => -Math.PI / 2 + (index / count) * Math.PI * 2
    const pointOf = (index: number, ratio: number) => {
      const angle = angleOf(index)
      return [centerX + Math.cos(angle) * radius * ratio, centerY + Math.sin(angle) * radius * ratio]
    }

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 12}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    // 网格环
    for (let ring = rings; ring >= 1; ring--) {
      const ratio = ring / rings
      const points = Array.from({ length: count }, (_, index) => pointOf(index, ratio).map((v) => v.toFixed(1)).join(',')).join(' ')
      parts.push(`<polygon points="${points}" fill="${ring === rings ? '#f8fafc' : 'none'}" stroke="#e2e8f0" stroke-width="1"/>`)
      const [tx, ty] = pointOf(0, ratio)
      parts.push(`<text x="${tx + 6}" y="${ty + 12}" font-size="10" fill="#cbd5e1">${Math.round(max * ratio)}</text>`)
    }

    // 轴线与维度名
    axisNames.forEach((name, index) => {
      const [x, y] = pointOf(index, 1)
      parts.push(`<line x1="${centerX}" y1="${centerY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`)
      const [lx, ly] = pointOf(index, 1.14)
      const anchor = Math.abs(lx - centerX) < 6 ? 'middle' : lx > centerX ? 'start' : 'end'
      const dy = ly < centerY - 10 ? -4 : ly > centerY + 10 ? 12 : 4
      parts.push(`<text x="${lx.toFixed(1)}" y="${(ly + dy).toFixed(1)}" font-size="13" fill="#334155" text-anchor="${anchor}">${escapeXml(name)}</text>`)
    })

    // 数据多边形
    const alpha = Number(fill)
    parsed.series.forEach((series, seriesIndex) => {
      const color = PALETTE[seriesIndex % PALETTE.length]
      const points = series.values
        .map((value, index) => {
          const ratio = Math.max(0, Math.min(1.2, value / max))
          return pointOf(index, ratio).map((v) => v.toFixed(1)).join(',')
        })
        .join(' ')
      parts.push(`<polygon points="${points}" fill="${color}" fill-opacity="${alpha}" stroke="${color}" stroke-width="2"/>`)
      series.values.forEach((value, index) => {
        const ratio = Math.max(0, Math.min(1.2, value / max))
        const [x, y] = pointOf(index, ratio)
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="#ffffff" stroke="${color}" stroke-width="2"/>`)
      })
    })

    // 图例
    let legendX = padding
    parsed.series.forEach((series, index) => {
      const color = PALETTE[index % PALETTE.length]
      parts.push(`<rect x="${legendX}" y="${height - 44}" width="12" height="12" rx="3" fill="${color}"/>`)
      parts.push(`<text x="${legendX + 18}" y="${height - 33}" font-size="12" fill="#475569">${escapeXml(series.name)}</text>`)
      legendX += 26 + series.name.length * 13
    })

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="雷达图生成器" description="一行一个对比对象，逗号分隔各维度得分，多组自动叠色">
      <Panel title="维度">
        <Field label="维度名" hint="至少 3 个，建议 5–8 个，逗号分隔">
          <Input value={dims} onChange={setDims} placeholder="价格, 性能, 交付速度" />
        </Field>
      </Panel>

      <Panel title="对比对象" action={<span className="chip">{parsed.series.length} 组</span>}>
        <TextBox value={text} onChange={setText} rows={6} placeholder="供应商 A, 8, 7, 6, 9, 5" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「名称, 值1, 值2…」，数值个数要和维度数一致
        </div>
        {mismatch && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>
            「{mismatch.name}」有 {mismatch.values.length} 个值，但维度有 {axisNames.length} 个
          </div>
        )}
        {parsed.errors.length > 0 && (
          <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>
            {parsed.errors.slice(0, 3).map((error) => <div key={error}>{error}</div>)}
          </div>
        )}
      </Panel>

      <Panel title="样式">
        <div className="grid2">
          <Field label="图表标题">
            <Input value={title} onChange={setTitle} placeholder="供应商能力对比" />
          </Field>
          <Field label="满值刻度" hint="auto 时按数据取整">
            <Input value={maxValue} onChange={setMaxValue} placeholder="auto" />
          </Field>
          <Field label="填充浓度">
            <Select
              value={fill}
              onChange={setFill}
              options={[
                { value: '0.08', label: '淡' },
                { value: '0.18', label: '标准' },
                { value: '0.3', label: '浓（单组时更好看）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={axisNames.length < 3 || parsed.series.length === 0 || Boolean(mismatch)}>生成雷达图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'radar.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'radar.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="雷达图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好维度和评分后点「生成雷达图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>所有维度共用一个满值刻度，跨维度比较才有意义；需要各维度独立归一请先自行换算。</li>
          <li>超过满值的点会被限制在网格外沿，方便看出「爆表」项。</li>
          <li>最多建议 4 组数据，再多颜色会互相干扰。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
