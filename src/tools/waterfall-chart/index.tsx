import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Item {
  name: string
  value: number
  total: boolean
}

const SAMPLE = [
  '期初收入, 860000',
  '新增客户, 240000',
  '存量续费, 90000',
  '退款冲减, -65000',
  '渠道折扣, -38000',
  '合计, 0',
].join('\n')

const TOTAL_WORDS = ['合计', '总计', '小计', '结果', '期末']

const fmt = (value: number) => {
  const abs = Math.abs(value)
  if (abs >= 100000000) return `${(value / 100000000).toFixed(2)}亿`
  if (abs >= 10000) return `${(value / 10000).toFixed(1)}万`
  if (abs >= 1000) return value.toLocaleString('zh-CN')
  return String(Math.round(value * 100) / 100)
}

export default function WaterfallChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('年度收入拆解')
  const [showValue, setShowValue] = useState('on')
  const [upColor, setUpColor] = useState('#0ea5e9')
  const [downColor, setDownColor] = useState('#f43f5e')
  const [totalColor, setTotalColor] = useState('#0f766e')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const items: Item[] = []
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
        const value = Number(cells[1].replace(/[^\d.-]/g, ''))
        if (!Number.isFinite(value)) {
          errors.push(`第 ${index + 1} 行数值无效：${cells[1]}`)
          return
        }
        const isTotal = TOTAL_WORDS.some((word) => cells[0].includes(word))
        items.push({ name: cells[0], value, total: isTotal })
      })

    // 计算每根柱子的上下边界
    let running = 0
    const bars = items.map((item) => {
      if (item.total) {
        const from = 0
        const to = running
        return { ...item, from, to, delta: running }
      }
      const from = running
      const to = running + item.value
      running = to
      return { ...item, from, to, delta: item.value }
    })

    return { bars, errors }
  }, [text])

  const build = () => {
    const bars = parsed.bars
    if (bars.length === 0) {
      setSvg('')
      return
    }
    const values = bars.flatMap((bar) => [bar.from, bar.to, 0])
    const rawMin = Math.min(...values)
    const rawMax = Math.max(...values)
    const span = Math.max(1, rawMax - rawMin)
    const min = rawMin < 0 ? rawMin - span * 0.08 : 0
    const max = rawMax + span * 0.12

    const padding = 34
    const axisWidth = 66
    const barWidth = 54
    const gap = 30
    const chartH = 430
    const headerH = 66
    const width = padding * 2 + axisWidth + bars.length * (barWidth + gap)
    const height = headerH + chartH + 76

    const yOf = (value: number) => headerH + chartH - ((value - min) / (max - min)) * chartH
    const xOf = (index: number) => padding + axisWidth + index * (barWidth + gap)

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 12}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    // 网格与刻度
    for (let i = 0; i <= 4; i++) {
      const value = min + ((max - min) * i) / 4
      const y = yOf(value)
      parts.push(`<line x1="${padding + axisWidth}" y1="${y}" x2="${width - padding}" y2="${y}" stroke="#eef2f7" stroke-width="1"/>`)
      parts.push(`<text x="${padding + axisWidth - 8}" y="${y + 4}" font-size="11" fill="#94a3b8" text-anchor="end">${fmt(value)}</text>`)
    }

    // 零轴
    const zeroY = yOf(0)
    parts.push(`<line x1="${padding + axisWidth}" y1="${zeroY}" x2="${width - padding}" y2="${zeroY}" stroke="#cbd5e1" stroke-width="1.4"/>`)

    bars.forEach((bar, index) => {
      const x = xOf(index)
      const y1 = yOf(bar.from)
      const y2 = yOf(bar.to)
      const top = Math.min(y1, y2)
      const heightPx = Math.max(2, Math.abs(y2 - y1))
      const color = bar.total ? totalColor : bar.delta >= 0 ? upColor : downColor
      parts.push(`<rect x="${x}" y="${top}" width="${barWidth}" height="${heightPx}" rx="3" fill="${color}"/>`)

      // 连接虚线
      if (index < bars.length - 1) {
        const next = bars[index + 1]
        const connectY = yOf(bar.total ? bar.to : bar.to)
        const nextFrom = yOf(next.from)
        if (Math.abs(connectY - nextFrom) < 1) {
          parts.push(`<line x1="${x + barWidth}" y1="${connectY}" x2="${xOf(index + 1)}" y2="${connectY}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="3 3"/>`)
        }
      }

      if (showValue === 'on') {
        const labelY = bar.delta >= 0 || bar.total ? top - 8 : top + heightPx + 16
        const text = bar.total ? fmt(bar.to) : `${bar.delta > 0 ? '+' : ''}${fmt(bar.delta)}`
        parts.push(`<text x="${x + barWidth / 2}" y="${labelY}" font-size="12" font-weight="600" fill="${color}" text-anchor="middle">${escapeXml(text)}</text>`)
      }

      const label = bar.name.length > 7 ? `${bar.name.slice(0, 6)}…` : bar.name
      parts.push(`<text x="${x + barWidth / 2}" y="${height - 40}" font-size="11" fill="#475569" text-anchor="middle">${escapeXml(label)}</text>`)
    })

    // 结尾合计提示
    const last = bars[bars.length - 1]
    parts.push(`<text x="${padding}" y="${height - 12}" font-size="12" fill="#64748b">最终结果 ${fmt(last.to)} · 共 ${bars.length} 项</text>`)

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="瀑布图生成器" description="起点加增减项，自动串成瀑布，适合收入拆解、成本归因和预算差异分析">
      <Panel title="数据" action={<span className="chip">{parsed.bars.length} 项</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="新增客户, 240000" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「项目名, 数值」，正数为增加、负数为减少；名称含「合计 / 总计 / 结果」的行会画成落地柱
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
            <Input value={title} onChange={setTitle} placeholder="年度收入拆解" />
          </Field>
          <Field label="数值标注">
            <Select
              value={showValue}
              onChange={setShowValue}
              options={[
                { value: 'on', label: '显示增减值' },
                { value: 'off', label: '不显示' },
              ]}
            />
          </Field>
          <Field label="增加色">
            <Input value={upColor} onChange={setUpColor} placeholder="#0ea5e9" />
          </Field>
          <Field label="减少色">
            <Input value={downColor} onChange={setDownColor} placeholder="#f43f5e" />
          </Field>
          <Field label="合计色">
            <Input value={totalColor} onChange={setTotalColor} placeholder="#0f766e" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.bars.length === 0}>生成瀑布图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'waterfall.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'waterfall.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="瀑布图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成瀑布图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>每根柱子从上一项的结果处起跳，所以能直观看到「谁把结果推高了、谁拉低了」。</li>
          <li>合计行的数值可以随便填，实际按前面累计结果绘制。</li>
          <li>超过一万自动换成「万 / 亿」，省掉数零的痛苦；负数左侧会出现零轴。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
