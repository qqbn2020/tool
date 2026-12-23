import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { downloadSvgFile, downloadSvgPng, escapeXml } from '../../shared/lib/svg-export'

const COLORS = ['#2563eb', '#f59e0b', '#16a34a']

const numberOf = (text: string) => {
  const value = Number(text.replace(/[^\d.-]/g, ''))
  return Number.isFinite(value) ? value : 0
}

export default function VennChartTool() {
  const [title, setTitle] = useState('用户重叠分析')
  const [nameA, setNameA] = useState('小程序用户')
  const [nameB, setNameB] = useState('公众号粉丝')
  const [nameC, setNameC] = useState('APP 用户')
  const [totalA, setTotalA] = useState('12000')
  const [totalB, setTotalB] = useState('8500')
  const [totalC, setTotalC] = useState('6000')
  const [ab, setAb] = useState('3200')
  const [ac, setAc] = useState('2100')
  const [bc, setBc] = useState('1600')
  const [abc, setAbc] = useState('900')
  const [svg, setSvg] = useState('')

  const build = () => {
    const three = Boolean(nameC.trim())
    const width = 860
    const height = three ? 660 : 520
    const cx = width / 2
    const cy = three ? 372 : 300

    const maxTotal = Math.max(numberOf(totalA), numberOf(totalB), numberOf(totalC), 1)
    const radiusOf = (total: number) => 96 + 74 * Math.sqrt(total / maxTotal)

    const rA = radiusOf(numberOf(totalA))
    const rB = radiusOf(numberOf(totalB))
    const rC = radiusOf(numberOf(totalC))

    const posA = three ? { x: cx, y: cy - 92 } : { x: cx - 74, y: cy }
    const posB = three ? { x: cx - 86, y: cy + 62 } : { x: cx + 74, y: cy }
    const posC = { x: cx + 86, y: cy + 62 }

    const parts: string[] = []
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="PingFang SC, Microsoft YaHei, sans-serif">`)
    parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
    parts.push(`<text x="34" y="42" font-size="17" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`)

    const circle = (x: number, y: number, r: number, color: string) => {
      parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="2"/>`)
    }

    circle(posA.x, posA.y, rA, COLORS[0])
    circle(posB.x, posB.y, rB, COLORS[1])
    if (three) circle(posC.x, posC.y, rC, COLORS[2])

    // 集合名与总量
    const label = (x: number, y: number, name: string, total: string, anchor: string, color: string) => {
      parts.push(`<text x="${x}" y="${y}" font-size="14" font-weight="700" fill="${color}" text-anchor="${anchor}">${escapeXml(name)}</text>`)
      parts.push(`<text x="${x}" y="${y + 20}" font-size="12" fill="#64748b" text-anchor="${anchor}">${numberOf(total).toLocaleString('zh-CN')} 人</text>`)
    }
    label(posA.x, posA.y - rA - 12, nameA, totalA, 'middle', COLORS[0])
    label(three ? posB.x - rB - 10 : posB.x, three ? posB.y + 6 : posB.y - rB - 12, nameB, totalB, three ? 'end' : 'middle', COLORS[1])
    if (three) label(posC.x + rC + 10, posC.y + 6, nameC, totalC, 'start', COLORS[2])

    // 交集数值
    const center = { x: cx, y: cy }
    const place = (p: { x: number; y: number }, ratio: number) =>
      ({ x: center.x + (p.x - center.x) * ratio, y: center.y + (p.y - center.y) * ratio })

    const valueLabel = (x: number, y: number, value: string, caption?: string) => {
      const num = numberOf(value)
      if (!value.trim() || num === 0) return
      parts.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="13" font-weight="600" fill="#1f2937" text-anchor="middle">${num.toLocaleString('zh-CN')}</text>`)
      if (caption) parts.push(`<text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" font-size="10" fill="#94a3b8" text-anchor="middle">${escapeXml(caption)}</text>`)
    }

    if (three) {
      const pAB = place({ x: (posA.x + posB.x) / 2, y: (posA.y + posB.y) / 2 }, 0.66)
      const pAC = place({ x: (posA.x + posC.x) / 2, y: (posA.y + posC.y) / 2 }, 0.66)
      const pBC = place({ x: (posB.x + posC.x) / 2, y: (posB.y + posC.y) / 2 }, 0.66)
      valueLabel(pAB.x, pAB.y, ab, 'A∩B')
      valueLabel(pAC.x, pAC.y, ac, 'A∩C')
      valueLabel(pBC.x, pBC.y, bc, 'B∩C')
      valueLabel(cx, cy + 34, abc, '三者')
      // 各集合独有
      const onlyA = numberOf(totalA) - numberOf(ab) - numberOf(ac) + numberOf(abc)
      const onlyB = numberOf(totalB) - numberOf(ab) - numberOf(bc) + numberOf(abc)
      const onlyC = numberOf(totalC) - numberOf(ac) - numberOf(bc) + numberOf(abc)
      parts.push(`<text x="${(posA.x + 8).toFixed(1)}" y="${(posA.y - rA * 0.62).toFixed(1)}" font-size="12" fill="#475569" text-anchor="middle">仅 A ${onlyA.toLocaleString('zh-CN')}</text>`)
      parts.push(`<text x="${(posB.x - 8).toFixed(1)}" y="${(posB.y + rB * 0.62).toFixed(1)}" font-size="12" fill="#475569" text-anchor="middle">仅 B ${onlyB.toLocaleString('zh-CN')}</text>`)
      parts.push(`<text x="${(posC.x + 8).toFixed(1)}" y="${(posC.y + rC * 0.62).toFixed(1)}" font-size="12" fill="#475569" text-anchor="middle">仅 C ${onlyC.toLocaleString('zh-CN')}</text>`)
    } else {
      valueLabel(cx, cy - 26, ab, 'A∩B')
      const onlyA = numberOf(totalA) - numberOf(ab)
      const onlyB = numberOf(totalB) - numberOf(ab)
      parts.push(`<text x="${(posA.x - rA * 0.42).toFixed(1)}" y="${(cy + 4).toFixed(1)}" font-size="12" fill="#475569" text-anchor="middle">仅 A ${onlyA.toLocaleString('zh-CN')}</text>`)
      parts.push(`<text x="${(posB.x + rB * 0.42).toFixed(1)}" y="${(cy + 4).toFixed(1)}" font-size="12" fill="#475569" text-anchor="middle">仅 B ${onlyB.toLocaleString('zh-CN')}</text>`)
    }

    parts.push(`<text x="34" y="${height - 20}" font-size="11" fill="#94a3b8">圆半径按集合总量平方根等比缩放，交叠位置为示意，不严格等于面积比例</text>`)
    parts.push('</svg>')
    setSvg(parts.join(''))
  }

  return (
    <ToolLayout title="维恩图生成器" description="填两三个集合的总量与交集，自动画成维恩图并算出各集合独有部分">
      <Panel title="集合">
        <div className="grid2">
          <Field label="集合 A 名称">
            <Input value={nameA} onChange={setNameA} placeholder="小程序用户" />
          </Field>
          <Field label="A 总量">
            <Input value={totalA} onChange={setTotalA} placeholder="12000" />
          </Field>
          <Field label="集合 B 名称">
            <Input value={nameB} onChange={setNameB} placeholder="公众号粉丝" />
          </Field>
          <Field label="B 总量">
            <Input value={totalB} onChange={setTotalB} placeholder="8500" />
          </Field>
          <Field label="集合 C 名称" hint="留空则只画两个圈">
            <Input value={nameC} onChange={setNameC} placeholder="APP 用户" />
          </Field>
          <Field label="C 总量">
            <Input value={totalC} onChange={setTotalC} placeholder="6000" />
          </Field>
        </div>
      </Panel>

      <Panel title="交集">
        <div className="grid2">
          <Field label="A ∩ B">
            <Input value={ab} onChange={setAb} placeholder="3200" />
          </Field>
          <Field label="A ∩ C" hint="两集合模式忽略">
            <Input value={ac} onChange={setAc} placeholder="2100" />
          </Field>
          <Field label="B ∩ C" hint="两集合模式忽略">
            <Input value={bc} onChange={setBc} placeholder="1600" />
          </Field>
          <Field label="A ∩ B ∩ C" hint="两集合模式忽略">
            <Input value={abc} onChange={setAbc} placeholder="900" />
          </Field>
          <Field label="图表标题">
            <Input value={title} onChange={setTitle} placeholder="用户重叠分析" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build}>生成维恩图</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgFile(svg, 'venn.svg')} disabled={!svg}>下载 SVG</Button>
          <Button variant="ghost" onClick={() => svg && downloadSvgPng(svg, 'venn.png', 2)} disabled={!svg}>下载 PNG（2x）</Button>
        </div>
      </Panel>

      <Panel title="预览">
        {svg ? (
          <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)', padding: 8 }}>
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="维恩图预览" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>填好集合与交集后点「生成维恩图」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>「仅 A」= A 总量 − A∩B − A∩C + 三者交集，按容斥公式自动算。</li>
          <li>交集为空或填 0 的地方不显示数字，画面更干净。</li>
          <li>三个集合的圆交叠位置是排版示意，不做面积严格配平，看数字更准。</li>
          <li>如果交集加起来超过了某个集合总量，说明数据本身有问题，建议先核对。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
