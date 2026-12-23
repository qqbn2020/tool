import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Stage {
  name: string
  value: number
}

const SAMPLE = [
  '广告曝光, 120000',
  '落地页访问, 24000',
  '提交注册, 6200',
  '完成实名, 3800',
  '首次下单, 1450',
  '复购, 320',
].join('\n')

const fmtNumber = (value: number) => value.toLocaleString('zh-CN')

const percent = (value: number, base: number) => (base > 0 ? ((value / base) * 100).toFixed(1) : '0.0')

/** 把颜色按比例向白色混合，用于逐层渐浅 */
const mixWithWhite = (hex: string, ratio: number) => {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num = parseInt(full, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  const blend = (channel: number) => Math.round(channel + (255 - channel) * ratio)
  return `#${[blend(r), blend(g), blend(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export default function FunnelChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('注册转化漏斗')
  const [accent, setAccent] = useState('#6366f1')
  const [showRate, setShowRate] = useState('on')
  const [gap, setGap] = useState('10')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const stages: Stage[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/[,，\t|]+/).map((cell) => cell.trim())
        const value = Number((cells[cells.length - 1] ?? '').replace(/[^\d.-]/g, ''))
        if (!Number.isFinite(value) || value < 0) {
          errors.push(`第 ${index + 1} 行数值无效：${line}`)
          return
        }
        const name = cells.length > 1 ? cells.slice(0, -1).join(' ') : `阶段 ${index + 1}`
        stages.push({ name, value })
      })
    return { stages, errors }
  }, [text])

  const build = () => {
    const stages = parsed.stages
    if (stages.length === 0) {
      setSvg('')
      return
    }
    const max = Math.max(...stages.map((stage) => stage.value), 1)
    const stageH = 74
    const gapPx = Number(gap)
    const padding = 30
    const labelWidth = 210
    const bodyWidth = 470
    const width = labelWidth + bodyWidth + padding * 2 + 120
    const headerH = 62
    const height = headerH + stages.length * (stageH + gapPx) + padding

    const centerX = padding + labelWidth + bodyWidth / 2
    const widthOf = (value: number) => Math.max(6, (value / max) * bodyWidth)

    const shade = (index: number) => {
      const ratio = stages.length === 1 ? 0 : index / (stages.length - 1)
      return mixWithWhite(accent, Math.min(0.72, ratio * 0.72))
    }

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 12}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    stages.forEach((stage, index) => {
      const y = headerH + index * (stageH + gapPx)
      const topWidth = widthOf(stage.value)
      const next = stages[index + 1]
      const bottomWidth = next ? widthOf(next.value) : topWidth * 0.72
      const path = `M${centerX - topWidth / 2} ${y}L${centerX + topWidth / 2} ${y}L${centerX + bottomWidth / 2} ${y + stageH}L${centerX - bottomWidth / 2} ${y + stageH}Z`
      parts.push(`<path d="${path}" fill="${shade(index)}"/>`)

      // 阶段名（左侧）
      parts.push(`<text x="${padding + 4}" y="${y + stageH / 2 + 5}" font-size="13" fill="#0f172a">${escapeXml(stage.name)}</text>`)

      // 数值（居中）
      parts.push(`<text x="${centerX}" y="${y + stageH / 2 + 6}" font-size="16" font-weight="700" fill="#ffffff" text-anchor="middle">${fmtNumber(stage.value)}</text>`)

      // 转化率（右侧）
      if (showRate === 'on') {
        const first = stages[0].value
        const stepRate = index === 0 ? 100 : (stage.value / Math.max(1, stages[index - 1].value)) * 100
        const totalRate = (stage.value / Math.max(1, first)) * 100
        const x = centerX + bodyWidth / 2 + 18
        parts.push(`<text x="${x}" y="${y + stageH / 2 - 6}" font-size="13" font-weight="600" fill="${accent}">${stepRate.toFixed(1)}%</text>`)
        parts.push(`<text x="${x}" y="${y + stageH / 2 + 14}" font-size="11" fill="#94a3b8">累计 ${totalRate.toFixed(1)}%</text>`)
      }
    })

    // 底部汇总
    const last = stages[stages.length - 1]
    const overall = percent(last.value, stages[0].value)
    parts.push(`<text x="${padding}" y="${height - 12}" font-size="12" fill="#64748b">整体转化 ${overall}% · 累计流失 ${fmtNumber(stages[0].value - last.value)}</text>`)

    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="漏斗图生成器" description="一行一个阶段，自动算每层转化率和累计流失，导出 SVG/PNG 贴进复盘文档">
      <Panel title="阶段数据" action={<span className="chip">{parsed.stages.length} 层</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="落地页访问, 24000" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「阶段名, 数值」，按从上到下的顺序填写；数值递减时漏斗自然收窄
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
            <Input value={title} onChange={setTitle} placeholder="注册转化漏斗" />
          </Field>
          <Field label="主色">
            <Input value={accent} onChange={setAccent} placeholder="#6366f1" />
          </Field>
          <Field label="转化率标注">
            <Select
              value={showRate}
              onChange={setShowRate}
              options={[
                { value: 'on', label: '显示层级转化率与累计' },
                { value: 'off', label: '只显示数值' },
              ]}
            />
          </Field>
          <Field label="层间距">
            <Select
              value={gap}
              onChange={setGap}
              options={[
                { value: '4', label: '紧凑 4px' },
                { value: '10', label: '标准 10px' },
                { value: '20', label: '宽松 20px' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.stages.length === 0}>生成漏斗图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'funnel.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'funnel.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="漏斗图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好阶段后点「生成漏斗图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>层级转化率 = 本层 ÷ 上一层，累计转化率 = 本层 ÷ 第一层。</li>
          <li>阶段值不是单调递减也能画，只是形状会外扩，便于发现数据异常。</li>
          <li>越往下颜色越浅，视觉上强化「逐层流失」的观感。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
