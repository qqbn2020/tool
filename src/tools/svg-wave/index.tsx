import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

type Edge = 'bottom' | 'top'

const buildWave = (width: number, height: number, amplitude: number, periods: number, edge: Edge) => {
  // 用三次贝塞尔近似正弦：每个周期由两段 C 组成
  const mid = edge === 'bottom' ? height - amplitude : amplitude
  // 每个周期拆成两段二次贝塞尔：控制点一上一下，交替才能画出正弦感
  const half = width / (periods * 2)
  let d = `M0 ${mid.toFixed(1)}`
  for (let i = 0; i < periods * 2; i += 1) {
    const controlY = i % 2 === 0 ? mid - amplitude : mid + amplitude
    const endX = (i + 1) * half
    d += ` Q${(endX - half / 2).toFixed(1)} ${controlY.toFixed(1)} ${endX.toFixed(1)} ${mid.toFixed(1)}`
  }
  d += edge === 'bottom' ? ` L${width} ${height} L0 ${height} Z` : ` L${width} 0 L0 0 Z`
  return d
}

export default function SvgWaveTool() {
  const [width, setWidth] = useState('1440')
  const [height, setHeight] = useState('80')
  const [amplitude, setAmplitude] = useState('20')
  const [periods, setPeriods] = useState('6')
  const [color, setColor] = useState('#0ea5e9')
  const [edge, setEdge] = useState<Edge>('bottom')
  const toast = useToast()

  const out = useMemo(() => {
    const w = Math.max(100, Math.min(4000, Number(width) || 1440))
    const h = Math.max(20, Math.min(400, Number(height) || 80))
    const amp = Math.max(1, Math.min(h / 2, Number(amplitude) || 20))
    const p = Math.max(1, Math.min(30, Number(periods) || 6))
    const d = buildWave(w, h, amp, p, edge)
    const svg = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <path d="${d}" fill="${color}" />
</svg>`
    const css = `.wave-divider {
  display: block;
  width: 100%;
  height: ${h}px;
  background: url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27').replace(/"/g, '%22')}") no-repeat center / 100% 100%;
}`
    const layered = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
  <path d="${d}" fill="${color}" opacity="0.35" transform="translate(0 ${edge === 'bottom' ? -12 : 12})" />
  <path d="${d}" fill="${color}" />
</svg>`
    return { d, svg, css, layered, w, h }
  }, [amplitude, color, edge, height, periods, width])

  return (
    <ToolLayout title="SVG 波浪分隔线" description="用两三段三次贝塞尔就能拼出正弦波；配 preserveAspectRatio=none 才能随容器拉伸而不变形">
      <Panel title="参数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="画布宽" inline>
            <Input value={width} onChange={setWidth} type="number" min={100} max={4000} step={20} ariaLabel="宽度" style={{ width: 110 }} />
          </Field>
          <Field label="高度" inline>
            <Input value={height} onChange={setHeight} type="number" min={20} max={400} step={10} ariaLabel="高度" style={{ width: 100 }} />
          </Field>
          <Field label="振幅" inline>
            <Input value={amplitude} onChange={setAmplitude} type="number" min={1} max={200} step={2} ariaLabel="振幅" style={{ width: 100 }} />
          </Field>
          <Field label="周期数" inline>
            <Input value={periods} onChange={setPeriods} type="number" min={1} max={30} step={1} ariaLabel="周期数" style={{ width: 100 }} />
          </Field>
          <Field label="颜色" inline>
            <Input value={color} onChange={setColor} ariaLabel="颜色" style={{ width: 120 }} />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, alignItems: 'center', marginTop: 12 }}>
          <Segmented
            value={edge}
            onChange={(value) => setEdge(value as Edge)}
            options={[
              { value: 'bottom', label: '波浪在下（接下一屏）' },
              { value: 'top', label: '波浪在上' },
            ]}
          />
          <div style={{ minWidth: 200, flex: 1 }}>
            <Range value={Number(periods)} onChange={(value) => setPeriods(String(value))} min={1} max={30} step={1} ariaLabel="周期滑块" />
          </div>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ background: 'var(--surface-3)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
          <div style={{ height: 60, background: 'var(--surface-2)' }} />
          <div
            style={{ height: out.h, background: color, clipPath: `path("${out.d}")`, opacity: 0.9 }}
          />
          <div style={{ display: 'flex', justifyContent: 'center', padding: 12 }}>
            <div dangerouslySetInnerHTML={{ __html: out.svg.replace('<svg', '<svg style="width:100%;height:auto"') }} />
          </div>
        </div>
      </Panel>

      <Panel
        title="代码"
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(out.svg)
              toast(ok ? '已复制 SVG' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 SVG
          </Button>
        }
      >
        <ResultBox value={out.svg} rows={6} />
        <ResultBox value={out.css} rows={6} />
      </Panel>

      <Panel title="叠浪（两层错位更有层次）">
        <ResultBox value={out.layered} rows={5} />
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          叠浪时把上层 path 的 <span className="mono">opacity</span> 调低、上下平移几像素，避免两条波形完全重合显得生硬。
        </p>
      </Panel>
    </ToolLayout>
  )
}
