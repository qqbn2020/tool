import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Candle {
  date: string
  open: number
  high: number
  low: number
  close: number
}

const SAMPLE = [
  '2026-11-24, 32.10, 33.40, 31.80, 33.05',
  '2026-11-25, 33.05, 33.90, 32.60, 32.80',
  '2026-11-26, 32.80, 34.20, 32.70, 34.00',
  '2026-11-27, 34.00, 34.65, 33.50, 33.70',
  '2026-11-28, 33.70, 35.10, 33.60, 34.95',
  '2026-12-01, 34.95, 35.30, 34.10, 34.30',
  '2026-12-02, 34.30, 36.00, 34.20, 35.85',
  '2026-12-03, 35.85, 36.40, 35.10, 35.20',
  '2026-12-04, 35.20, 35.60, 34.30, 34.55',
  '2026-12-05, 34.55, 35.90, 34.40, 35.75',
  '2026-12-08, 35.75, 37.20, 35.60, 37.05',
  '2026-12-09, 37.05, 37.60, 36.20, 36.40',
].join('\n')

const numberOf = (text: string) => Number(text.replace(/[^\d.-]/g, ''))

const shortDate = (date: string) => {
  const clean = date.replace(/\//g, '-')
  const parts = clean.split('-')
  return parts.length >= 3 ? `${parts[1]}-${parts[2]}` : clean
}

export default function CandlestickChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('日 K 走势')
  const [scheme, setScheme] = useState('red')
  const [ma, setMa] = useState('ma5')
  const [grid, setGrid] = useState('on')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const candles: Candle[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
        if (cells.length < 5) {
          errors.push(`第 ${index + 1} 行需要 5 列：${line}`)
          return
        }
        const [open, high, low, close] = cells.slice(1, 5).map(numberOf)
        if ([open, high, low, close].some((value) => !Number.isFinite(value))) {
          errors.push(`第 ${index + 1} 行价格无效：${line}`)
          return
        }
        candles.push({ date: cells[0], open, high, low, close })
      })
    return { candles, errors }
  }, [text])

  const build = () => {
    const candles = parsed.candles
    if (candles.length === 0) {
      setSvg('')
      return
    }
    const padding = 34
    const axisW = 62
    const chartW = 940
    const chartH = 440
    const top = 74
    const width = padding * 2 + axisW + chartW
    const height = top + chartH + 62

    const lows = candles.map((item) => item.low)
    const highs = candles.map((item) => item.high)
    const rawMin = Math.min(...lows)
    const rawMax = Math.max(...highs)
    const span = Math.max(0.01, rawMax - rawMin)
    const min = rawMin - span * 0.08
    const max = rawMax + span * 0.08

    const yOf = (price: number) => top + chartH - ((price - min) / (max - min)) * chartH
    const slot = chartW / candles.length
    const bodyW = Math.max(2, Math.min(24, slot * 0.58))
    const xOf = (index: number) => padding + axisW + index * slot + slot / 2

    const upColor = scheme === 'red' ? '#dc2626' : '#16a34a'
    const downColor = scheme === 'red' ? '#16a34a' : '#dc2626'

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 14}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    const last = candles[candles.length - 1]
    const first = candles[0]
    const change = ((last.close - first.open) / first.open) * 100
    const trendColor = change >= 0 ? upColor : downColor
    parts.push(
      `<text x="${padding}" y="${padding + 38}" font-size="12" fill="#64748b">收 ${last.close.toFixed(2)} ·  区间 ${change >= 0 ? '+' : ''}${change.toFixed(2)}% · ${candles.length} 根</text>`,
    )

    // 网格与价格轴
    if (grid === 'on') {
      for (let i = 0; i <= 4; i++) {
        const price = min + ((max - min) * i) / 4
        const y = yOf(price)
        parts.push(`<line x1="${padding + axisW}" y1="${y}" x2="${padding + axisW + chartW}" y2="${y}" stroke="#eef2f7" stroke-width="1"/>`)
        parts.push(`<text x="${padding + axisW - 8}" y="${y + 4}" font-size="10" fill="#94a3b8" text-anchor="end">${price.toFixed(2)}</text>`)
      }
    }

    // 蜡烛
    candles.forEach((candle, index) => {
      const x = xOf(index)
      const rising = candle.close >= candle.open
      const color = rising ? upColor : downColor
      parts.push(`<line x1="${x}" y1="${yOf(candle.high)}" x2="${x}" y2="${yOf(candle.low)}" stroke="${color}" stroke-width="1.4"/>`)
      const yTop = yOf(Math.max(candle.open, candle.close))
      const yBottom = yOf(Math.min(candle.open, candle.close))
      const bodyH = Math.max(1.6, yBottom - yTop)
      parts.push(
        `<rect x="${(x - bodyW / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${bodyW.toFixed(1)}" height="${bodyH.toFixed(1)}" fill="${rising ? '#ffffff' : color}" stroke="${color}" stroke-width="1.2"/>`,
      )
    })

    // 均线
    const drawMa = (period: number, color: string) => {
      if (candles.length < period) return
      const points: string[] = []
      candles.forEach((_, index) => {
        if (index < period - 1) return
        const slice = candles.slice(index - period + 1, index + 1)
        const avg = slice.reduce((sum, item) => sum + item.close, 0) / period
        points.push(`${xOf(index).toFixed(1)},${yOf(avg).toFixed(1)}`)
      })
      if (points.length > 1) {
        parts.push(`<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="1.5" stroke-opacity="0.9"/>`)
      }
    }
    if (ma !== 'none') drawMa(5, '#2563eb')
    if (ma === 'ma10' || ma === 'both') drawMa(10, '#f59e0b')

    // 日期轴
    const step = Math.max(1, Math.ceil(candles.length / 10))
    candles.forEach((candle, index) => {
      if (index % step !== 0) return
      parts.push(`<text x="${xOf(index).toFixed(1)}" y="${top + chartH + 20}" font-size="10" fill="#94a3b8" text-anchor="middle">${escapeXml(shortDate(candle.date))}</text>`)
    })

    // 图例
    let legendX = padding + axisW
    const legend: Array<[string, string]> = []
    if (ma !== 'none') legend.push(['MA5', '#2563eb'])
    if (ma === 'ma10' || ma === 'both') legend.push(['MA10', '#f59e0b'])
    legend.push([`涨 ${scheme === 'red' ? '红' : '绿'}`, upColor])
    legend.push([`跌 ${scheme === 'red' ? '绿' : '红'}`, downColor])
    legend.forEach(([label, color]) => {
      parts.push(`<rect x="${legendX}" y="${height - 34}" width="10" height="10" rx="2" fill="${color}"/>`)
      parts.push(`<text x="${legendX + 15}" y="${height - 25}" font-size="11" fill="#64748b">${escapeXml(label)}</text>`)
      legendX += 24 + label.length * 12
    })

    parts.push(`<text x="${width - padding}" y="${height - 25}" font-size="11" fill="${trendColor}" text-anchor="end">区间 ${change >= 0 ? '上涨' : '下跌'}</text>`)
    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="K 线图生成器" description="一行一根蜡烛，粘贴开高低收即出图，复盘笔记和文章配图都能用">
      <Panel title="行情数据" action={<span className="chip">{parsed.candles.length} 根</span>}>
        <TextBox value={text} onChange={setText} rows={10} placeholder="2026-11-24, 32.10, 33.40, 31.80, 33.05" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「日期, 开盘, 最高, 最低, 收盘」，按时间顺序从上往下填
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
            <Input value={title} onChange={setTitle} placeholder="日 K 走势" />
          </Field>
          <Field label="涨跌配色">
            <Select
              value={scheme}
              onChange={setScheme}
              options={[
                { value: 'red', label: '红涨绿跌（A 股习惯）' },
                { value: 'green', label: '绿涨红跌（欧美习惯）' },
              ]}
            />
          </Field>
          <Field label="均线">
            <Select
              value={ma}
              onChange={setMa}
              options={[
                { value: 'none', label: '不画均线' },
                { value: 'ma5', label: 'MA5' },
                { value: 'ma10', label: 'MA10' },
                { value: 'both', label: 'MA5 + MA10' },
              ]}
            />
          </Field>
          <Field label="网格">
            <Select
              value={grid}
              onChange={setGrid}
              options={[
                { value: 'on', label: '显示价格网格' },
                { value: 'off', label: '极简无网格' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.candles.length === 0}>生成 K 线图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'candlestick.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'candlestick.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="K 线图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好数据后点「生成 K 线图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>收盘高于开盘画空心阳线，低于开盘画实心阴线，配色可按 A 股或欧美习惯切换。</li>
          <li>均线是收盘价的简单移动平均，根数不足时自动不出线。</li>
          <li>数据根数多时日期轴会自动抽样，避免文字堆在一起。</li>
          <li>本工具只做可视化，不做行情下载，也不构成任何投资建议。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
