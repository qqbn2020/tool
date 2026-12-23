import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Step {
  lane: string
  name: string
}

const SAMPLE = [
  '客户 | 提交售后申请',
  '客服 | 受理并核对订单',
  '客服 | 判断是否在保修期',
  '技术 | 远程诊断',
  '仓储 | 备件出库',
  '物流 | 上门换件',
  '客服 | 回访并结单',
].join('\n')

const LANE_COLORS = ['#0891b2', '#2563eb', '#7c3aed', '#0f766e', '#ea580c', '#be123c', '#4d7c0f']

const wrapChars = (text: string, perLine: number, maxLines: number) => {
  const lines: string[] = []
  let line = ''
  let width = 0
  Array.from(text).forEach((char) => {
    const w = /[\u4e00-\u9fa5，。、：；！？]/.test(char) ? 1 : 0.6
    if (width + w > perLine && line) {
      lines.push(line)
      line = char
      width = w
    } else {
      line += char
      width += w
    }
  })
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, Math.max(1, Math.floor(perLine) - 1))}…`
    return kept
  }
  return lines
}

export default function SwimlaneChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('售后换件流程')
  const [boxHeight, setBoxHeight] = useState('58')
  const [showNumber, setShowNumber] = useState('on')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const steps: Step[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const cells = line.split(/\s*[|｜]\s*/)
        if (cells.length < 2) {
          errors.push(`第 ${index + 1} 行缺少泳道：${line}`)
          return
        }
        steps.push({ lane: cells[0].trim() || '流程', name: cells.slice(1).join(' ').trim() })
      })
    const lanes: string[] = []
    steps.forEach((step) => {
      if (!lanes.includes(step.lane)) lanes.push(step.lane)
    })
    return { steps, lanes, errors }
  }, [text])

  const build = () => {
    const { steps, lanes } = parsed
    if (steps.length === 0 || lanes.length === 0) {
      setSvg('')
      return
    }
    const padding = 32
    const headerW = 118
    const chartW = 1180
    const gap = 26
    const boxW = Math.max(96, Math.min(220, (chartW - headerW - (steps.length - 1) * gap) / steps.length))
    const boxH = Number(boxHeight)
    const laneH = boxH + 58
    const top = 78
    const width = padding * 2 + headerW + steps.length * boxW + (steps.length - 1) * gap
    const height = top + lanes.length * laneH + 40

    const xOf = (index: number) => padding + headerW + index * (boxW + gap)
    const laneY = (lane: string) => top + lanes.indexOf(lane) * laneH
    const boxY = (lane: string) => laneY(lane) + (laneH - boxH) / 2

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding + 14}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    // 泳道底纹与表头
    lanes.forEach((lane, index) => {
      const y = laneY(lane)
      const color = LANE_COLORS[index % LANE_COLORS.length]
      parts.push(`<rect x="${padding}" y="${y}" width="${headerW + steps.length * boxW + (steps.length - 1) * gap}" height="${laneH}" fill="${index % 2 === 0 ? '#f8fafc' : '#ffffff'}" stroke="#e8eef6" stroke-width="1"/>`)
      parts.push(`<rect x="${padding}" y="${y}" width="${headerW}" height="${laneH}" fill="${color}" fill-opacity="0.1"/>`)
      parts.push(`<rect x="${padding}" y="${y}" width="4" height="${laneH}" fill="${color}"/>`)
      parts.push(`<text x="${padding + headerW / 2}" y="${y + laneH / 2 + 5}" font-size="13" font-weight="600" fill="${color}" text-anchor="middle">${escapeXml(lane)}</text>`)
    })

    // 连线
    steps.forEach((step, index) => {
      if (index === steps.length - 1) return
      const next = steps[index + 1]
      const x1 = xOf(index) + boxW
      const y1 = boxY(step.lane) + boxH / 2
      const x2 = xOf(index + 1)
      const y2 = boxY(next.lane) + boxH / 2
      const color = index === 0 ? '#334155' : '#64748b'
      if (Math.abs(y1 - y2) < 1) {
        parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2 - 7}" y2="${y2}" stroke="${color}" stroke-width="1.6"/>`)
      } else {
        const midX = x1 + gap / 2
        parts.push(
          `<path d="M${x1} ${y1}H${midX}V${y2}H${x2 - 7}" fill="none" stroke="${color}" stroke-width="1.6"/>`,
        )
      }
      parts.push(`<path d="M${x2} ${y2}l-8 -4.5v9z" fill="${color}"/>`)
    })

    // 步骤框
    steps.forEach((step, index) => {
      const x = xOf(index)
      const y = boxY(step.lane)
      const color = LANE_COLORS[lanes.indexOf(step.lane) % LANE_COLORS.length]
      parts.push(`<rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="8" fill="#ffffff" stroke="${color}" stroke-width="1.6"/>`)
      parts.push(`<rect x="${x}" y="${y}" width="${boxW}" height="4" rx="2" fill="${color}"/>`)
      const lines = wrapChars(step.name, Math.max(6, Math.floor((boxW - 24) / 12.5)), 2)
      const startY = y + boxH / 2 + 5 - ((lines.length - 1) * 16) / 2 + (showNumber === 'on' ? 3 : 0)
      lines.forEach((line, lineIndex) => {
        parts.push(`<text x="${x + boxW / 2}" y="${startY + lineIndex * 16}" font-size="12" fill="#0f172a" text-anchor="middle">${escapeXml(line)}</text>`)
      })
      if (showNumber === 'on') {
        parts.push(`<circle cx="${x + 12}" cy="${y + 12}" r="9" fill="${color}"/>`)
        parts.push(`<text x="${x + 12}" y="${y + 16}" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">${index + 1}</text>`)
      }
    })

    parts.push(`<text x="${padding}" y="${height - 16}" font-size="12" fill="#94a3b8">${steps.length} 个步骤 · ${lanes.length} 条泳道</text>`)
    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="泳道流程图生成器" description="按顺序写「角色 | 步骤」，自动按角色分道、跨道折线连接">
      <Panel title="流程步骤" action={<span className="chip">{parsed.steps.length} 步 · {parsed.lanes.length} 道</span>}>
        <TextBox value={text} onChange={setText} rows={9} placeholder="客户 | 提交售后申请" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「角色 | 步骤」，行的先后就是流程先后；泳道顺序按角色首次出现的顺序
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
            <Input value={title} onChange={setTitle} placeholder="售后换件流程" />
          </Field>
          <Field label="步骤框高度">
            <Select
              value={boxHeight}
              onChange={setBoxHeight}
              options={[
                { value: '50', label: '单行 50px' },
                { value: '58', label: '标准 58px' },
                { value: '72', label: '双行 72px' },
              ]}
            />
          </Field>
          <Field label="序号">
            <Select
              value={showNumber}
              onChange={setShowNumber}
              options={[
                { value: 'on', label: '显示步骤序号' },
                { value: 'off', label: '不显示' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.steps.length === 0}>生成泳道图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'swimlane.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'swimlane.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="泳道图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好步骤后点「生成泳道图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>同一泳道之间是直线箭头，跨泳道会自动走直角折线，不会压到别的框。</li>
          <li>步骤多时框会自动变窄，超过 10 步建议拆成两段流程。</li>
          <li>角色名就是泳道名，同一个角色写多次也只占一条道。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
