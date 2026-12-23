import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

interface Transition {
  from: string
  to: string
  event: string
}

const SAMPLE = [
  '待付款 > 已付款 : 支付成功',
  '待付款 > 已取消 : 超时未付',
  '已付款 > 待发货 : 审核通过',
  '待发货 > 已发货 : 仓库出库',
  '已发货 > 已完成 : 确认收货',
  '已发货 > 退款中 : 申请退款',
  '退款中 > 已退款 : 客服同意',
  '退款中 > 已发货 : 驳回退款',
  '已完成 > 售后中 : 发起售后',
].join('\n')

export default function StateMachineChartTool() {
  const [text, setText] = useState(SAMPLE)
  const [title, setTitle] = useState('订单状态流转')
  const [initial, setInitial] = useState('待付款')
  const [finals, setFinals] = useState('已完成, 已取消, 已退款')
  const [accent, setAccent] = useState('#6d28d9')
  const [svg, setSvg] = useState('')

  const parsed = useMemo(() => {
    const transitions: Transition[] = []
    const errors: string[] = []
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, index) => {
        const match = line.match(/^(.+?)\s*(?:>|->|→|=>)\s*(.+?)(?:\s*[:：]\s*(.*))?$/)
        if (!match) {
          errors.push(`第 ${index + 1} 行格式不对：${line}`)
          return
        }
        transitions.push({ from: match[1].trim(), to: match[2].trim(), event: (match[3] ?? '').trim() })
      })
    const states: string[] = []
    transitions.forEach((item) => {
      if (!states.includes(item.from)) states.push(item.from)
      if (!states.includes(item.to)) states.push(item.to)
    })
    return { transitions, states, errors }
  }, [text])

  const build = () => {
    const { transitions, states } = parsed
    if (states.length === 0) {
      setSvg('')
      return
    }
    const n = states.length
    const radius = Math.max(190, n * 34)
    const boxW = 136
    const boxH = 46
    const padding = 60
    const centerX = radius + padding + 60
    const centerY = radius + padding + 40
    const width = (radius + padding + 60) * 2
    const height = (radius + padding + 40) * 2 - 20

    const posOf = (name: string) => {
      const index = states.indexOf(name)
      const angle = -Math.PI / 2 + (index / n) * Math.PI * 2
      return [centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius] as const
    }

    const finalList = finals.split(/[,，、\s]+/).filter(Boolean)
    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="${padding}" y="${padding - 14}" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    const pairCount = new Map<string, number>()
    transitions.forEach((item) => {
      const key = `${item.from}→${item.to}`
      pairCount.set(key, (pairCount.get(key) ?? 0) + 1)
    })
    const pairSeen = new Map<string, number>()

    transitions.forEach((item) => {
      const [x0, y0] = posOf(item.from)
      const [x1, y1] = posOf(item.to)

      if (item.from === item.to) {
        // 自环
        parts.push(
          `<path d="M${x0 + 18} ${y0 - boxH / 2}C${x0 + 54} ${y0 - boxH / 2 - 62} ${x0 + 6} ${y0 - boxH / 2 - 62} ${x0 - 14} ${y0 - boxH / 2 - 4}" fill="none" stroke="${accent}" stroke-width="1.6"/>`,
        )
        parts.push(`<path d="M${x0 - 14} ${y0 - boxH / 2 - 2}l-1 -10 9 6z" fill="${accent}"/>`)
        if (item.event) {
          parts.push(`<text x="${x0 + 30}" y="${y0 - boxH / 2 - 58}" font-size="11" fill="#475569" text-anchor="middle">${escapeXml(item.event)}</text>`)
        }
        return
      }

      const dx = x1 - x0
      const dy = y1 - y0
      const len = Math.hypot(dx, dy) || 1
      const ux = dx / len
      const uy = dy / len
      const key = `${item.from}→${item.to}`
      const seen = (pairSeen.get(key) ?? 0) + 1
      pairSeen.set(key, seen)
      const total = pairCount.get(key) ?? 1
      const bend = (seen - total / 2 - 0.5) * 36 + (dx >= 0 ? -1 : 1) * 22

      // 椭圆边界交点
      const edge = (vx: number, vy: number) => 1 / Math.sqrt((vx / (boxW / 2)) ** 2 + (vy / (boxH / 2)) ** 2 || 1)
      const r0 = edge(ux, uy)
      const startX = x0 + ux * r0
      const startY = y0 + uy * r0
      const endX = x1 - ux * r0 - ux * 4
      const endY = y1 - uy * r0 - uy * 4
      const midX = (startX + endX) / 2 - uy * bend
      const midY = (startY + endY) / 2 + ux * bend

      parts.push(`<path d="M${startX.toFixed(1)} ${startY.toFixed(1)}Q${midX.toFixed(1)} ${midY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}" fill="none" stroke="${accent}" stroke-width="1.6" stroke-opacity="0.85"/>`)

      // 箭头：方向取曲线末端切线
      const tanX = endX - midX
      const tanY = endY - midY
      const tanLen = Math.hypot(tanX, tanY) || 1
      const vx = tanX / tanLen
      const vy = tanY / tanLen
      const baseX = endX - vx * 10
      const baseY = endY - vy * 10
      parts.push(
        `<path d="M${endX.toFixed(1)} ${endY.toFixed(1)}L${(baseX - vy * 5).toFixed(1)} ${(baseY + vx * 5).toFixed(1)}L${(baseX + vy * 5).toFixed(1)} ${(baseY - vx * 5).toFixed(1)}Z" fill="${accent}"/>`,
      )

      if (item.event) {
        const labelX = (startX + 2 * midX + endX) / 4
        const labelY = (startY + 2 * midY + endY) / 4
        const boxWidth = item.event.length * 11 + 10
        parts.push(`<rect x="${(labelX - boxWidth / 2).toFixed(1)}" y="${(labelY - 11).toFixed(1)}" width="${boxWidth}" height="17" rx="4" fill="#ffffff" fill-opacity="0.92"/>`)
        parts.push(`<text x="${labelX.toFixed(1)}" y="${(labelY + 1).toFixed(1)}" font-size="11" fill="#475569" text-anchor="middle">${escapeXml(item.event)}</text>`)
      }
    })

    // 初始状态箭头
    if (initial && states.includes(initial)) {
      const [ix, iy] = posOf(initial)
      parts.push(`<line x1="${ix - boxW / 2 - 54}" y1="${iy}" x2="${ix - boxW / 2 - 6}" y2="${iy}" stroke="#0f172a" stroke-width="1.8"/>`)
      parts.push(`<path d="M${ix - boxW / 2 - 4} ${iy}l-9 -5v10z" fill="#0f172a"/>`)
      parts.push(`<circle cx="${ix - boxW / 2 - 62}" cy="${iy}" r="7" fill="#0f172a"/>`)
      parts.push(`<text x="${ix - boxW / 2 - 74}" y="${iy + 4}" font-size="11" fill="#64748b" text-anchor="end">开始</text>`)
    }

    // 状态节点
    states.forEach((name) => {
      const [x, y] = posOf(name)
      const isFinal = finalList.includes(name)
      const isInit = name === initial
      parts.push(`<rect x="${(x - boxW / 2).toFixed(1)}" y="${(y - boxH / 2).toFixed(1)}" width="${boxW}" height="${boxH}" rx="10" fill="${isInit ? accent : '#ffffff'}" stroke="${accent}" stroke-width="1.8"/>`)
      if (isFinal) {
        parts.push(`<rect x="${(x - boxW / 2 + 4).toFixed(1)}" y="${(y - boxH / 2 + 4).toFixed(1)}" width="${boxW - 8}" height="${boxH - 8}" rx="7" fill="none" stroke="${accent}" stroke-width="1"/>`)
      }
      const maxChars = Math.floor((boxW - 18) / 12.5)
      const label = Array.from(name).length > maxChars ? `${Array.from(name).slice(0, maxChars - 1).join('')}…` : name
      parts.push(`<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" font-size="12.5" font-weight="600" fill="${isInit ? '#ffffff' : '#0f172a'}" text-anchor="middle">${escapeXml(label)}</text>`)
    })

    parts.push(`<text x="${padding}" y="${height - 18}" font-size="11" fill="#94a3b8">${states.length} 个状态 · ${transitions.length} 条流转 · 双线框为终态</text>`)
    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="状态机图生成器" description="列出流转规则，自动环形布局并标出事件，订单、工单、审批状态一图看完">
      <Panel title="流转规则" action={<span className="chip">{parsed.states.length} 状态 · {parsed.transitions.length} 流转</span>}>
        <TextBox value={text} onChange={setText} rows={10} placeholder="待付款 > 已付款 : 支付成功" />
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          每行「状态A &gt; 状态B : 事件」，事件可省略；同一对状态写多条会自动错开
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
            <Input value={title} onChange={setTitle} placeholder="订单状态流转" />
          </Field>
          <Field label="初始状态">
            <Input value={initial} onChange={setInitial} placeholder="待付款" />
          </Field>
          <Field label="终态" hint="多个用逗号分隔，画双线框">
            <Input value={finals} onChange={setFinals} placeholder="已完成, 已取消" />
          </Field>
          <Field label="主线颜色">
            <Input value={accent} onChange={setAccent} placeholder="#6d28d9" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={parsed.states.length === 0}>生成状态机图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'state-machine.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'state-machine.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="状态机图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好规则后点「生成状态机图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>状态按首次出现的顺序沿圆周排布，流转规则越多圆心越大。</li>
          <li>自流转（A → A）画成节点上方的小回环，不会和别的线打架。</li>
          <li>初始状态填名称即可，会自动从左侧画一个实心圆箭头进来。</li>
          <li>终态用双线框标记，方便一眼看出流程的出口有几个。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
