import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const FILTER_ID = 'svg-filter-preview'

export default function SvgFilterGenTool() {
  const [blur, setBlur] = useState(0)
  const [saturate, setSaturate] = useState(100)
  const [hue, setHue] = useState(0)
  const [shadow, setShadow] = useState<'on' | 'off'>('on')
  const [dx, setDx] = useState(6)
  const [dy, setDy] = useState(6)
  const [shadowBlur, setShadowBlur] = useState(10)
  const [shadowColor, setShadowColor] = useState('#000000')
  const [opacity, setOpacity] = useState(0.35)
  const [noise, setNoise] = useState(0)
  const toast = useToast()

  const filterXml = useMemo(() => {
    const parts: string[] = [`<filter id="${FILTER_ID}" x="-20%" y="-20%" width="140%" height="140%">`]
    if (blur > 0) parts.push(`  <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="blur" />`)
    if (saturate !== 100) {
      parts.push(`  <feColorMatrix in="SourceGraphic" type="saturate" values="${(saturate / 100).toFixed(2)}" result="sat" />`)
    }
    if (hue !== 0) {
      parts.push(`  <feColorMatrix in="SourceGraphic" type="hueRotate" values="${hue}" result="hue" />`)
    }
    const source = blur > 0 ? 'blur' : saturate !== 100 ? 'sat' : hue !== 0 ? 'hue' : 'SourceGraphic'
    if (shadow === 'on') {
      parts.push(
        `  <feDropShadow in="${source}" dx="${dx}" dy="${dy}" stdDeviation="${shadowBlur}" flood-color="${shadowColor}" flood-opacity="${opacity}" />`,
      )
    }
    if (noise > 0) {
      parts.push(`  <feTurbulence type="fractalNoise" baseFrequency="${(noise / 1000).toFixed(3)}" numOctaves="3" result="noise" />`)
      parts.push(`  <feComposite in="SourceGraphic" in2="noise" operator="in" />`)
    }
    parts.push('</filter>')
    return parts.join('\n')
  }, [blur, saturate, hue, shadow, dx, dy, shadowBlur, shadowColor, opacity, noise])

  const cssUsage = useMemo(() => {
    return `.target {\n  filter: url(#${FILTER_ID});\n}\n\n/* 内联 SVG 里放上 <defs> 包裹的 filter 定义，或改成外部文件引用 url(icons.svg#${FILTER_ID}) */`
  }, [])

  const filterStyle = useMemo(
    () => ({
      filter: `url(#${FILTER_ID})`,
    }),
    [],
  )

  return (
    <ToolLayout title="SVG 滤镜生成器" description="用滑块拼出 SVG filter：模糊、饱和度、色相、投影与噪点，右侧实时预览并可复制完整代码。">
      <Panel title="参数">
        <Field label={`模糊 stdDeviation ${blur}`}>
          <Range value={blur} onChange={setBlur} min={0} max={20} step={0.5} ariaLabel="模糊半径" />
        </Field>
        <div className="grid2">
          <Field label={`饱和度 ${saturate}%`}>
            <Range value={saturate} onChange={setSaturate} min={0} max={300} step={5} ariaLabel="饱和度" />
          </Field>
          <Field label={`色相旋转 ${hue}°`}>
            <Range value={hue} onChange={setHue} min={0} max={360} step={5} ariaLabel="色相旋转" />
          </Field>
        </div>
        <Field label={`噪点强度 ${noise}`} hint="0 表示不加，数值越大颗粒越细">
          <Range value={noise} onChange={setNoise} min={0} max={200} step={5} ariaLabel="噪点强度" />
        </Field>
      </Panel>

      <Panel title="投影">
        <Field label="启用">
          <Segmented
            value={shadow}
            onChange={value => setShadow(value as 'on' | 'off')}
            options={[
              { value: 'on', label: 'feDropShadow' },
              { value: 'off', label: '不要投影' },
            ]}
          />
        </Field>
        {shadow === 'on' && (
          <>
            <div className="grid2">
              <Field label="水平偏移 dx">
                <Input value={String(dx)} onChange={value => setDx(Number(value) || 0)} type="number" step={1} />
              </Field>
              <Field label="垂直偏移 dy">
                <Input value={String(dy)} onChange={value => setDy(Number(value) || 0)} type="number" step={1} />
              </Field>
            </div>
            <Field label={`阴影模糊 ${shadowBlur}`}>
              <Range value={shadowBlur} onChange={setShadowBlur} min={0} max={40} step={1} ariaLabel="阴影模糊" />
            </Field>
            <Field label={`阴影不透明度 ${opacity}`}>
              <Range value={opacity} onChange={setOpacity} min={0} max={1} step={0.05} ariaLabel="阴影不透明度" />
            </Field>
            <div className="row" style={{ gap: 8, alignItems: 'center' }}>
              <Field label="阴影颜色">
                <div className="row" style={{ gap: 8 }}>
                  <input
                    type="color"
                    value={shadowColor}
                    onChange={event => setShadowColor(event.target.value)}
                    style={{ width: 44, height: 34, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'transparent' }}
                  />
                  <Input value={shadowColor} onChange={setShadowColor} placeholder="#000000" />
                </div>
              </Field>
            </div>
          </>
        )}
      </Panel>

      <Panel title="预览">
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <defs>
            <filter id={FILTER_ID} x="-20%" y="-20%" width="140%" height="140%">
              {blur > 0 && <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />}
              {saturate !== 100 && (
                <feColorMatrix in="SourceGraphic" type="saturate" values={(saturate / 100).toFixed(2)} result="sat" />
              )}
              {hue !== 0 && <feColorMatrix in="SourceGraphic" type="hueRotate" values={String(hue)} result="hue" />}
              {shadow === 'on' && (
                <feDropShadow
                  in={blur > 0 ? 'blur' : saturate !== 100 ? 'sat' : hue !== 0 ? 'hue' : 'SourceGraphic'}
                  dx={dx}
                  dy={dy}
                  stdDeviation={shadowBlur}
                  floodColor={shadowColor}
                  floodOpacity={opacity}
                />
              )}
            </filter>
          </defs>
        </svg>
        <div
          style={{
            padding: 40,
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-3)',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              ...filterStyle,
              width: 220,
              height: 120,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #6366f1, #14b8a6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 600,
            }}
          >
            filter 预览
          </div>
        </div>
      </Panel>

      <Panel
        title="代码"
        action={
          <Button
            onClick={() => {
              void copyText(filterXml)
              toast('已复制 filter 定义', 'success')
            }}
          >
            复制 filter
          </Button>
        }
      >
        <ResultBox value={filterXml} rows={12} />
        <div className="faint" style={{ marginTop: 12 }}>用法：</div>
        <ResultBox value={cssUsage} rows={6} />
      </Panel>
    </ToolLayout>
  )
}
