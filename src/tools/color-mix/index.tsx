import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { ResultBox, Segmented, Field, Button, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const parseHex = (raw: string): [number, number, number] => {
  let text = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(text)) text = [...text].map((char) => char + char).join('')
  if (!/^[0-9a-f]{6}$/i.test(text)) throw new Error(`颜色「${raw}」不是 #RGB 或 #RRGGBB`)
  return [0, 2, 4].map((offset) => Number.parseInt(text.slice(offset, offset + 2), 16)) as [number, number, number]
}

const toHex = (rgb: [number, number, number]): string =>
  `#${rgb.map((value) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0')).join('')}`

const rgbToHsl = ([r, g, b]: [number, number, number]): [number, number, number] => {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  if (max === min) return [0, 0, lightness * 100]
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let hue = 0
  if (max === red) hue = ((green - blue) / delta + (green < blue ? 6 : 0)) / 6
  else if (max === green) hue = ((blue - red) / delta + 2) / 6
  else hue = ((red - green) / delta + 4) / 6
  return [hue * 360, saturation * 100, lightness * 100]
}

const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
  const hue = ((h % 360) + 360) % 360 / 360
  const saturation = s / 100
  const lightness = l / 100
  if (saturation === 0) {
    const value = lightness * 255
    return [value, value, value]
  }
  const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation
  const p = 2 * lightness - q
  const channel = (t: number): number => {
    let value = t
    if (value < 0) value += 1
    if (value > 1) value -= 1
    if (value < 1 / 6) return p + (q - p) * 6 * value
    if (value < 1 / 2) return q
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6
    return p
  }
  return [channel(hue + 1 / 3) * 255, channel(hue) * 255, channel(hue - 1 / 3) * 255]
}

export default function ColorMixTool() {
  const [from, setFrom] = useState('#2563eb')
  const [to, setTo] = useState('#f97316')
  const [steps, setSteps] = useState('6')
  const [space, setSpace] = useState<'srgb' | 'hsl'>('srgb')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      const a = parseHex(from)
      const b = parseHex(to)
      const count = Math.max(2, Math.min(30, Number(steps) || 6))
      const list: { hex: string; rgb: string; percent: number }[] = []
      const startHsl = rgbToHsl(a)
      const endHsl = rgbToHsl(b)
      let hueStart = startHsl[0]
      let hueEnd = endHsl[0]
      if (hueEnd - hueStart > 180) hueStart += 360
      if (hueStart - hueEnd > 180) hueEnd += 360
      for (let index = 0; index < count; index++) {
        const ratio = count === 1 ? 0 : index / (count - 1)
        const rgb: [number, number, number] =
          space === 'srgb'
            ? [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio, a[2] + (b[2] - a[2]) * ratio]
            : hslToRgb(
                hueStart + (hueEnd - hueStart) * ratio,
                startHsl[1] + (endHsl[1] - startHsl[1]) * ratio,
                startHsl[2] + (endHsl[2] - startHsl[2]) * ratio,
              )
        const rounded: [number, number, number] = [Math.round(rgb[0]), Math.round(rgb[1]), Math.round(rgb[2])]
        list.push({
          hex: toHex(rounded),
          rgb: `rgb(${rounded.join(', ')})`,
          percent: Math.round(ratio * 100),
        })
      }
      const gradient = `background: linear-gradient(90deg, ${list.map((item) => `${item.hex} ${item.percent}%`).join(', ')});`
      const swatches = list.map((item) => item.hex).join(', ')
      return { error: '', list, gradient, swatches }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '解析失败', list: [], gradient: '', swatches: '' }
    }
  }, [from, to, steps, space])

  return (
    <ToolLayout title="颜色插值与渐变" description="做色阶、图表配色、hover 过渡色，先在这里把中间那几档取准">
      <Panel
        title="参数"
        action={
          <Segmented
            value={space}
            onChange={(value) => setSpace(value as 'srgb' | 'hsl')}
            options={[
              { value: 'srgb', label: 'sRGB 插值' },
              { value: 'hsl', label: 'HSL 插值' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="起始色" inline>
            <Input value={from} onChange={setFrom} placeholder="#2563eb" ariaLabel="起始色" />
          </Field>
          <Field label="结束色" inline>
            <Input value={to} onChange={setTo} placeholder="#f97316" ariaLabel="结束色" />
          </Field>
          <Field label="档数" inline hint="2–30">
            <Input value={steps} onChange={setSteps} type="number" min={2} max={30} ariaLabel="档数" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel
            title="预览"
            action={
              <Button
                variant="ghost"
                onClick={() => copyText(out.gradient).then((ok) => toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error'))}
              >
                复制 CSS
              </Button>
            }
          >
            <div
              style={{
                height: 64,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                background: `linear-gradient(90deg, ${out.list.map((item) => `${item.hex} ${item.percent}%`).join(', ')})`,
              }}
            />
            <div style={{ marginTop: 12 }}>
              <ResultBox value={out.gradient} rows={2} />
            </div>
          </Panel>

          <Panel title="色值清单">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>位置</th>
                  <th style={{ width: 110 }}>HEX</th>
                  <th>RGB</th>
                  <th style={{ width: 60 }}>色块</th>
                </tr>
              </thead>
              <tbody>
                {out.list.map((item) => (
                  <tr key={item.percent + item.hex}>
                    <td className="mono">{item.percent}%</td>
                    <td className="mono">{item.hex}</td>
                    <td className="mono faint">{item.rgb}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 22,
                          height: 22,
                          borderRadius: 6,
                          background: item.hex,
                          border: '1px solid var(--border)',
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              sRGB 直接线性插值，两端对比强时中间会发灰；HSL 走色相环，蓝→橙这类互补色过渡会更艳。
              要更符合人眼感知，工程上常用 OKLCH（CSS <code className="mono">color-mix(in oklch, a, b)</code>）或 Lab 插值。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
