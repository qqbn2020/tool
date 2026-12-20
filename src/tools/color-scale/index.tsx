import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
const LIGHT_OFFSET: Record<number, number> = { 50: 0.44, 100: 0.38, 200: 0.3, 300: 0.21, 400: 0.11, 500: 0, 600: -0.09, 700: -0.17, 800: -0.24, 900: -0.3, 950: -0.37 }
const SAT: Record<number, number> = { 50: 0.85, 100: 0.9, 200: 0.9, 300: 0.92, 400: 0.96, 500: 1, 600: 1, 700: 1, 800: 1, 900: 1, 950: 1 }

function parseHex(source: string) {
  const text = source.trim().replace('#', '')
  const full = text.length === 3 ? text.split('').map(char => char + char).join('') : text
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) }
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const delta = max - min
  let h = 0
  let s = 0
  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min)
    if (max === rn) h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6
    else if (max === gn) h = ((bn - rn) / delta + 2) / 6
    else h = ((rn - gn) / delta + 4) / 6
  }
  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hslToHex(h: number, s: number, l: number) {
  const hue = ((h % 360) + 360) % 360 / 360
  const sat = Math.max(0, Math.min(1, s / 100))
  const light = Math.max(0, Math.min(1, l / 100))
  const hue2rgb = (p: number, q: number, t: number) => {
    let value = t
    if (value < 0) value += 1
    if (value > 1) value -= 1
    if (value < 1 / 6) return p + (q - p) * 6 * value
    if (value < 1 / 2) return q
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6
    return p
  }
  let r: number
  let g: number
  let b: number
  if (sat === 0) {
    r = light
    g = light
    b = light
  } else {
    const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat
    const p = 2 * light - q
    r = hue2rgb(p, q, hue + 1 / 3)
    g = hue2rgb(p, q, hue)
    b = hue2rgb(p, q, hue - 1 / 3)
  }
  const toHex = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 255).toString(16).padStart(2, '0')
  return '#' + toHex(r) + toHex(g) + toHex(b)
}

export default function ColorScaleTool() {
  const toast = useToast()
  const [base, setBase] = useState('#6366f1')
  const [name, setName] = useState('brand')
  const [saturation, setSaturation] = useState('100')

  const scale = useMemo(() => {
    const rgb = parseHex(base)
    if (!rgb) return null
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b)
    const satBoost = Math.max(0, Math.min(160, Number(saturation) || 100)) / 100
    const up = (98 - hsl.l) / 44
    const down = (hsl.l - 4) / 37
    return STEPS.map(step => {
      const offset = LIGHT_OFFSET[step] * 100
      const shift = offset > 0 ? offset * up : offset * down
      return {
        step,
        hex: hslToHex(hsl.h, Math.min(100, hsl.s * SAT[step] * satBoost), Math.max(3, Math.min(99, hsl.l + shift))),
      }
    })
  }, [base, saturation])

  const css = useMemo(() => {
    if (!scale) return ''
    return [':root {', ...scale.map(item => `  --${name || 'brand'}-${item.step}: ${item.hex};`), '}'].join('\n')
  }, [scale, name])

  const plain = useMemo(() => (scale ? scale.map(item => `${item.step}: ${item.hex}`).join('\n') : ''), [scale])

  return (
    <ToolLayout
      title="色阶生成器"
      description="给一个主色，生成 50 到 950 的完整色阶，可直接用作设计系统的主题变量"
    >
      <Panel title="基色">
        <div className="grid2">
          <Field label="主色（500 级）">
            <Input value={base} onChange={setBase} placeholder="#6366f1" />
          </Field>
          <Field label="变量名前缀">
            <Input value={name} onChange={setName} placeholder="brand" />
          </Field>
        </div>
        <Field label={`饱和度系数 ${saturation}%`} hint="调低会更灰，调高更鲜艳">
          <Input value={saturation} onChange={setSaturation} type="number" min={0} max={160} step={5} />
        </Field>
        {!scale && <div style={{ color: 'var(--danger)', fontSize: 13 }}>请输入 3 位或 6 位十六进制颜色</div>}
      </Panel>

      {scale && (
        <>
          <Panel title="色板">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, minmax(0, 1fr))', gap: 6 }}>
              {scale.map(item => (
                <div key={item.step} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      height: 64,
                      borderRadius: 'var(--radius-sm)',
                      background: item.hex,
                      border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                    }}
                    title={`${item.step} ${item.hex}`}
                  />
                  <div style={{ fontSize: 11, marginTop: 4 }}>{item.step}</div>
                  <div className="mono faint" style={{ fontSize: 10 }}>
                    {item.hex}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="CSS 变量">
            <ResultBox value={css} rows={13} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(css)
                  toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制 CSS
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  const ok = await copyText(plain)
                  toast(ok ? '已复制色值' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制色值列表
              </Button>
            </div>
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>500 级固定为基色，往两侧调整明度：50 最浅用于背景，950 最深用于正文或强调。</li>
          <li>常用组合：`50` 做卡片底色、`500` 做主要按钮、`600` 悬停、`700` 按下，深色模式下整体降 2–3 级。</li>
          <li>色阶保持在同一个色相上，视觉才对得齐；需要对比色请另起一套前缀。</li>
          <li>文字压在 500 级背景上要检查对比度，WCAG AA 要求正文 ≥ 4.5:1。</li>
          <li>生成算法在 HSL 空间做明度插值，和 Tailwind 官方色板数值不同但规律一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
