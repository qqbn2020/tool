import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Range } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Layer {
  x: number
  y: number
  blur: number
  spread: number
  color: string
  inset: boolean
}

const DEFAULTS: Layer[] = [
  { x: 0, y: 1, blur: 2, spread: 0, color: 'rgba(0, 0, 0, 0.08)', inset: false },
  { x: 0, y: 8, blur: 24, spread: -8, color: 'rgba(0, 0, 0, 0.16)', inset: false },
]

const toCss = (layer: Layer): string =>
  `${layer.inset ? 'inset ' : ''}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${layer.color}`

export default function CssShadowTool() {
  const [layers, setLayers] = useState<Layer[]>(DEFAULTS)
  const toast = useToast()

  const update = (index: number, patch: Partial<Layer>) => {
    setLayers((prev) => prev.map((layer, i) => (i === index ? { ...layer, ...patch } : layer)))
  }

  const css = layers.map(toCss).join(', ')

  return (
    <ToolLayout title="CSS 阴影生成器" description="真实界面里的阴影几乎都是两层叠加：一层贴边描边、一层扩散投射">
      <Panel
        title="预览"
        action={
          <Button
            variant="ghost"
            onClick={() => copyText(`box-shadow: ${css};`).then((ok) => toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制 CSS
          </Button>
        }
      >
        <div style={{ display: 'grid', placeItems: 'center', padding: '36px 0', background: '#f1f5f9', borderRadius: 'var(--radius-md)' }}>
          <div
            style={{
              width: 180,
              height: 120,
              borderRadius: 12,
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              boxShadow: css,
            }}
          />
        </div>
        <ResultBox value={`box-shadow: ${css};`} rows={3} />
      </Panel>

      {layers.map((layer, index) => (
        <Panel
          key={index}
          title={`第 ${index + 1} 层`}
          action={
            <div className="row" style={{ gap: 8 }}>
              <Button variant="ghost" onClick={() => update(index, { inset: !layer.inset })}>
                {layer.inset ? '内阴影 ✓' : '内阴影'}
              </Button>
              <Button
                variant="danger"
                disabled={layers.length === 1}
                onClick={() => setLayers((prev) => prev.filter((_, i) => i !== index))}
              >
                删除
              </Button>
            </div>
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <Field label={`水平偏移 ${layer.x}px`} hint="-40 ~ 40">
              <Range value={layer.x} onChange={(value) => update(index, { x: value })} min={-40} max={40} step={1} ariaLabel="水平偏移" />
            </Field>
            <Field label={`垂直偏移 ${layer.y}px`} hint="正数向下">
              <Range value={layer.y} onChange={(value) => update(index, { y: value })} min={-40} max={40} step={1} ariaLabel="垂直偏移" />
            </Field>
            <Field label={`模糊 ${layer.blur}px`}>
              <Range value={layer.blur} onChange={(value) => update(index, { blur: value })} min={0} max={80} step={1} ariaLabel="模糊" />
            </Field>
            <Field label={`扩散 ${layer.spread}px`} hint="负数收缩，常用来做贴边描边">
              <Range value={layer.spread} onChange={(value) => update(index, { spread: value })} min={-40} max={40} step={1} ariaLabel="扩散" />
            </Field>
            <div className="row" style={{ gap: 12, alignItems: 'flex-end' }}>
              <Field label="颜色" inline hint="支持 rgba()">
                <Input value={layer.color} onChange={(value) => update(index, { color: value })} ariaLabel="颜色" />
              </Field>
              <span className="mono faint" style={{ fontSize: 12.5 }}>{toCss(layer)}</span>
            </div>
          </div>
        </Panel>
      ))}

      <Panel title="操作">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <Button onClick={() => setLayers((prev) => [...prev, { x: 0, y: 12, blur: 32, spread: -4, color: 'rgba(0, 0, 0, 0.2)', inset: false }])}>
            加一层
          </Button>
          <Button variant="ghost" onClick={() => setLayers(DEFAULTS)}>恢复默认</Button>
        </div>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          层序从上到下对应 CSS 里逗号分隔的先后：写在前面的一层画在最上面。深色主题下把颜色换成
          {' '}<code className="mono">rgba(0, 0, 0, 0.5)</code> 这类更重的黑，或改用带主色的阴影（如
          {' '}<code className="mono">rgba(37, 99, 235, 0.25)</code>）会更有氛围。
        </p>
      </Panel>
    </ToolLayout>
  )
}
