import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Dir = 'up' | 'down' | 'left' | 'right' | 'tl' | 'tr' | 'bl' | 'br'

export default function CssTriangleTool() {
  const [dir, setDir] = useState<Dir>('up')
  const [width, setWidth] = useState('16')
  const [height, setHeight] = useState('12')
  const [color, setColor] = useState('#0f766e')
  const [bubble, setBubble] = useState<'off' | 'on'>('off')
  const toast = useToast()

  const w = Math.max(1, Number(width) || 16)
  const h = Math.max(1, Number(height) || 12)

  const out = useMemo(() => {
    const transparent = 'transparent'
    let borders: string
    switch (dir) {
      case 'up':
        borders = `border-left: ${w}px solid ${transparent};\n  border-right: ${w}px solid ${transparent};\n  border-bottom: ${h}px solid ${color};`
        break
      case 'down':
        borders = `border-left: ${w}px solid ${transparent};\n  border-right: ${w}px solid ${transparent};\n  border-top: ${h}px solid ${color};`
        break
      case 'left':
        borders = `border-top: ${h}px solid ${transparent};\n  border-bottom: ${h}px solid ${transparent};\n  border-right: ${w}px solid ${color};`
        break
      case 'right':
        borders = `border-top: ${h}px solid ${transparent};\n  border-bottom: ${h}px solid ${transparent};\n  border-left: ${w}px solid ${color};`
        break
      case 'tl':
        borders = `border-top: ${h}px solid ${color};\n  border-right: ${w}px solid ${transparent};`
        break
      case 'tr':
        borders = `border-top: ${h}px solid ${color};\n  border-left: ${w}px solid ${transparent};`
        break
      case 'bl':
        borders = `border-bottom: ${h}px solid ${color};\n  border-right: ${w}px solid ${transparent};`
        break
      default:
        borders = `border-bottom: ${h}px solid ${color};\n  border-left: ${w}px solid ${transparent};`
    }
    const css = `.triangle {
  width: 0;
  height: 0;
  ${borders}
}`
    const sideW = `${w}px solid transparent`
    const sideH = `${h}px solid transparent`
    const map: Record<Dir, CSSProperties> = {
      up: { borderLeft: sideW, borderRight: sideW, borderBottom: `${h}px solid ${color}` },
      down: { borderLeft: sideW, borderRight: sideW, borderTop: `${h}px solid ${color}` },
      left: { borderTop: sideH, borderBottom: sideH, borderRight: `${w}px solid ${color}` },
      right: { borderTop: sideH, borderBottom: sideH, borderLeft: `${w}px solid ${color}` },
      tl: { borderTop: `${h}px solid ${color}`, borderRight: `${w}px solid transparent` },
      tr: { borderTop: `${h}px solid ${color}`, borderLeft: `${w}px solid transparent` },
      bl: { borderBottom: `${h}px solid ${color}`, borderRight: `${w}px solid transparent` },
      br: { borderBottom: `${h}px solid ${color}`, borderLeft: `${w}px solid transparent` },
    }
    const style: CSSProperties = { width: 0, height: 0, ...map[dir] }
    return { css, style }
  }, [dir, w, h, color])

  const arrowCss = useMemo(() => `.arrow {
  display: inline-block;
  width: ${w}px;
  height: ${w}px;
  border-top: 2px solid ${color};
  border-right: 2px solid ${color};
  transform: rotate(${{ up: -45, right: 45, down: 135, left: -135, tl: -90, tr: 0, br: 90, bl: 180 }[dir]}deg);
}` , [dir, w, color])

  return (
    <ToolLayout title="CSS 三角形生成" description="不用图片、不用 SVG，三个 border 就能画出实心三角与箭头">
      <Panel
        title="形状"
        action={
          <Segmented
            value={dir}
            onChange={(value) => setDir(value as Dir)}
            options={[
              { value: 'up', label: '朝上' },
              { value: 'down', label: '朝下' },
              { value: 'left', label: '朝左' },
              { value: 'right', label: '朝右' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="底边 / 高（px）" inline>
            <Input value={width} onChange={setWidth} type="number" min={1} step={2} ariaLabel="宽" style={{ width: 90 }} />
          </Field>
          <Field label="高度（px）" inline>
            <Input value={height} onChange={setHeight} type="number" min={1} step={2} ariaLabel="高" style={{ width: 90 }} />
          </Field>
          <Field label="颜色" inline>
            <Input value={color} onChange={setColor} ariaLabel="颜色" style={{ width: 120 }} />
          </Field>
          <input type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label="取色" style={{ width: 44, height: 34, border: 'none', background: 'none' }} />
          <Segmented
            value={bubble}
            onChange={(value) => setBubble(value as 'off' | 'on')}
            options={[
              { value: 'off', label: '单独三角' },
              { value: 'on', label: '气泡尖角' },
            ]}
          />
          <Segmented
            value={dir}
            onChange={(value) => setDir(value as Dir)}
            options={[
              { value: 'tl', label: '左上角' },
              { value: 'tr', label: '右上角' },
              { value: 'bl', label: '左下角' },
              { value: 'br', label: '右下角' },
            ]}
          />
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: 28, display: 'flex', justifyContent: 'center' }}>
          {bubble === 'on' ? (
            <div style={{ position: 'relative', background: color, color: '#fff', padding: '12px 18px', borderRadius: 10, fontSize: 14 }}>
              这是一段提示气泡
              <span
                style={{
                  position: 'absolute',
                  width: 0,
                  height: 0,
                  ...({
                    top: '100%',
                    left: 24,
                    borderLeft: `${w}px solid transparent`,
                    borderRight: `${w}px solid transparent`,
                    borderTop: `${h}px solid ${color}`,
                  } as Record<string, string | number>),
                }}
              />
            </div>
          ) : (
            <div style={{ padding: 20 }}>
              <div style={{ transform: 'scale(4)', ...out.style }} />
            </div>
          )}
        </div>
        <p className="faint" style={{ margin: '8px 0 0' }}>
          {bubble === 'on' ? '气泡尖角按实际尺寸显示' : `预览放大 4 倍，实际尺寸 ${w} × ${h}px`}
        </p>
      </Panel>

      <Panel
        title="三角形代码"
        action={<Button variant="ghost" onClick={() => copyText(out.css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={out.css} rows={8} />
      </Panel>

      <Panel
        title="箭头（旋转半个方框）"
        action={<Button variant="ghost" onClick={() => copyText(arrowCss).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={arrowCss} rows={10} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          三角形靠「宽高为 0 + 三边 border」实现，撑出形状的是有颜色的那条边。
          箭头则是只留两条相邻边再旋转 45°，比三角形更细、更适合做下拉箭头。
          想改颜色渐变或加阴影，建议直接用 SVG 或 <code className="mono">clip-path</code>。
        </p>
      </Panel>
    </ToolLayout>
  )
}
