import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function SvgRingTool() {
  const [percent, setPercent] = useState('68')
  const [size, setSize] = useState('140')
  const [stroke, setStroke] = useState('12')
  const [color, setColor] = useState('#0ea5e9')
  const [track, setTrack] = useState('#e2e8f0')
  const [cap, setCap] = useState<'round' | 'butt'>('round')
  const [label, setLabel] = useState('on')
  const toast = useToast()

  const geom = useMemo(() => {
    const box = Math.max(40, Math.min(400, Number(size) || 140))
    const width = Math.max(2, Math.min(box / 3, Number(stroke) || 12))
    const radius = (box - width) / 2
    const circumference = 2 * Math.PI * radius
    const value = Math.max(0, Math.min(100, Number(percent) || 0))
    const dash = (value / 100) * circumference
    return { box, width, radius, circumference, value, dash, center: box / 2 }
  }, [size, stroke, percent])

  const svg = useMemo(() => {
    const { box, width, radius, circumference, dash, center } = geom
    return `<svg width="${box}" height="${box}" viewBox="0 0 ${box} ${box}" role="img" aria-label="进度 ${geom.value}%">
  <circle cx="${center}" cy="${center}" r="${radius.toFixed(2)}" fill="none"
          stroke="${track}" stroke-width="${width}" />
  <circle cx="${center}" cy="${center}" r="${radius.toFixed(2)}" fill="none"
          stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}"
          stroke-dasharray="${circumference.toFixed(2)}"
          stroke-dashoffset="${(circumference - dash).toFixed(2)}"
          transform="rotate(-90 ${center} ${center})"
          style="transition: stroke-dashoffset 0.6s ease" />
${label === 'on' ? `  <text x="${center}" y="${center}" text-anchor="middle" dominant-baseline="central"\n        font-size="${(box * 0.22).toFixed(1)}" font-weight="600" fill="${color}">${geom.value}%</text>\n` : ''}</svg>`
  }, [geom, track, color, cap, label])

  const cssAnim = `.ring-progress {
  /* 让圆环从 0 长到目标值：只改 dashoffset */
  stroke-dasharray: ${geom.circumference.toFixed(2)};
  stroke-dashoffset: ${geom.circumference.toFixed(2)};
  animation: ring-fill 0.8s ease forwards;
}

@keyframes ring-fill {
  to { stroke-dashoffset: ${(geom.circumference - geom.dash).toFixed(2)}; }
}`

  return (
    <ToolLayout title="SVG 环形进度" description="仪表盘、完成度用的圆环：一个 circle + dasharray 就够，比 canvas 轻很多">
      <Panel title="参数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="百分比" inline>
            <Input value={percent} onChange={setPercent} type="number" min={0} max={100} ariaLabel="百分比" style={{ width: 90 }} />
          </Field>
          <Field label="尺寸（px）" inline>
            <Input value={size} onChange={setSize} type="number" min={40} max={400} step={10} ariaLabel="尺寸" style={{ width: 100 }} />
          </Field>
          <Field label="线宽（px）" inline>
            <Input value={stroke} onChange={setStroke} type="number" min={2} max={60} ariaLabel="线宽" style={{ width: 100 }} />
          </Field>
          <Field label="进度色" inline>
            <Input value={color} onChange={setColor} ariaLabel="进度色" style={{ width: 110 }} />
          </Field>
          <Field label="底色" inline>
            <Input value={track} onChange={setTrack} ariaLabel="轨道色" style={{ width: 110 }} />
          </Field>
          <Field label="线端" inline>
            <Segmented
              value={cap}
              onChange={(value) => setCap(value as 'round' | 'butt')}
              options={[
                { value: 'round', label: '圆角' },
                { value: 'butt', label: '平头' },
              ]}
            />
          </Field>
          <Field label="中心文字" inline>
            <Segmented
              value={label}
              onChange={(value) => setLabel(String(value))}
              options={[
                { value: 'on', label: '显示' },
                { value: 'off', label: '隐藏' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ display: 'flex', justifyContent: 'center', padding: 24, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)' }}>
          <div dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 150 }}>半径</td>
              <td className="mono">{geom.radius.toFixed(2)} px</td>
            </tr>
            <tr>
              <td>周长</td>
              <td className="mono">{geom.circumference.toFixed(2)} px</td>
            </tr>
            <tr>
              <td>实线长度 / dashoffset</td>
              <td className="mono">{geom.dash.toFixed(2)} / {(geom.circumference - geom.dash).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel
        title="SVG 代码"
        action={<Button variant="ghost" onClick={() => copyText(svg).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={svg} rows={16} />
      </Panel>

      <Panel
        title="入场动画"
        action={<Button variant="ghost" onClick={() => copyText(cssAnim).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={cssAnim} rows={10} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          圆环从 12 点方向顺时针增长：<code className="mono">transform="rotate(-90 cx cy)"</code> 把起点转到顶部，
          再用 <code className="mono">stroke-dasharray</code> = 周长、<code className="mono">stroke-dashoffset</code> = 周长 − 实线长度。
          线宽大于半径时圆环会自交，改小线宽或加大尺寸即可。
        </p>
      </Panel>
    </ToolLayout>
  )
}
