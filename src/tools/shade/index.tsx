import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Range } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './shade.module.css'

interface Hsl {
  h: number
  s: number
  l: number
}

function normalizeHex(input: string): string | null {
  let text = input.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(text)) text = text.split('').map((char) => char + char).join('')
  if (/^[0-9a-fA-F]{6}$/.test(text)) return `#${text.toLowerCase()}`
  return null
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)))
  return `#${[r, g, b].map((channel) => clamp(channel).toString(16).padStart(2, '0')).join('')}`
}

function hexToHsl(hex: string): Hsl {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lightness = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: lightness * 100 }
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let hue = 0
  if (max === r) hue = ((g - b) / delta + (g < b ? 6 : 0)) / 6
  else if (max === g) hue = ((b - r) / delta + 2) / 6
  else hue = ((r - g) / delta + 4) / 6
  return { h: hue * 360, s: saturation * 100, l: lightness * 100 }
}

function hslToHex({ h, s, l }: Hsl): string {
  const hue = ((h % 360) + 360) % 360 / 360
  const saturation = Math.max(0, Math.min(100, s)) / 100
  const lightness = Math.max(0, Math.min(100, l)) / 100
  if (saturation === 0) {
    const value = lightness * 255
    return rgbToHex(value, value, value)
  }
  const q = lightness < 0.5 ? lightness * (1 + saturation) : lightness + saturation - lightness * saturation
  const p = 2 * lightness - q
  const channel = (t: number) => {
    let temp = t
    if (temp < 0) temp += 1
    if (temp > 1) temp -= 1
    if (temp < 1 / 6) return p + (q - p) * 6 * temp
    if (temp < 1 / 2) return q
    if (temp < 2 / 3) return p + (q - p) * (2 / 3 - temp) * 6
    return p
  }
  return rgbToHex(channel(hue + 1 / 3) * 255, channel(hue) * 255, channel(hue - 1 / 3) * 255)
}

function mixHex(a: string, b: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  return rgbToHex(r1 + (r2 - r1) * weight, g1 + (g2 - g1) * weight, b1 + (b2 - b1) * weight)
}

export default function ShadeTool() {
  const [base, setBase] = useState('#4f46e5')
  const [steps, setSteps] = useState(5)
  const [mixWith, setMixWith] = useState('#ffffff')
  const toast = useToast()

  const valid = normalizeHex(base)

  const groups = useMemo(() => {
    if (!valid) return []
    const hsl = hexToHsl(valid)
    const tints = Array.from({ length: steps }, (_, index) => {
      const weight = (index + 1) / (steps + 1)
      return { label: `变浅 ${Math.round(weight * 100)}%`, hex: hslToHex({ ...hsl, l: hsl.l + (100 - hsl.l) * weight }) }
    })
    const shades = Array.from({ length: steps }, (_, index) => {
      const weight = (index + 1) / (steps + 1)
      return { label: `加深 ${Math.round(weight * 100)}%`, hex: hslToHex({ ...hsl, l: hsl.l * (1 - weight) }) }
    })
    return [
      { title: '深浅色阶', items: [...tints, { label: '基准色', hex: valid }, ...shades.reverse()] },
      {
        title: '色相变化',
        items: [
          { label: '互补 +180°', hex: hslToHex({ ...hsl, h: hsl.h + 180 }) },
          { label: '三角 +120°', hex: hslToHex({ ...hsl, h: hsl.h + 120 }) },
          { label: '三角 +240°', hex: hslToHex({ ...hsl, h: hsl.h + 240 }) },
          { label: '邻近 -30°', hex: hslToHex({ ...hsl, h: hsl.h - 30 }) },
          { label: '邻近 +30°', hex: hslToHex({ ...hsl, h: hsl.h + 30 }) },
          { label: '去饱和', hex: hslToHex({ ...hsl, s: hsl.s * 0.35 }) },
        ],
      },
      {
        title: `与 ${mixWith} 混合`,
        items: [0.25, 0.5, 0.75].map((weight) => ({
          label: `混合 ${Math.round(weight * 100)}%`,
          hex: mixHex(valid, normalizeHex(mixWith) ?? '#ffffff', weight),
        })),
      },
    ]
  }, [valid, steps, mixWith])

  const copy = async (hex: string) => {
    if (await copyText(hex)) toast(`已复制 ${hex}`, 'success')
    else toast('复制失败', 'error')
  }

  return (
    <ToolLayout
      title="颜色调配生成器"
      description="从一个基准色生成整套深浅色阶、互补与邻近色，配色时逐个复制即可"
    >
      <Panel title="基准色">
        <div className={styles.top}>
          <input
            type="color"
            className={styles.picker}
            value={valid ?? '#4f46e5'}
            onChange={(event) => setBase(event.target.value)}
            aria-label="选择基准色"
          />
          <Input value={base} onChange={setBase} ariaLabel="基准色十六进制" />
          <div className={styles.rangeBox}>
            <span className={styles.rangeLabel}>色阶数量 {steps}</span>
            <Range value={steps} onChange={setSteps} min={2} max={8} />
          </div>
          <Field label="混合色">
            <Input value={mixWith} onChange={setMixWith} ariaLabel="混合色十六进制" />
          </Field>
        </div>
        {!valid && <div className={styles.error}>请输入合法的十六进制颜色，例如 #4f46e5</div>}
      </Panel>

      {groups.map((group) => (
        <Panel key={group.title} title={group.title}>
          <div className={styles.swatches}>
            {group.items.map((item) => (
              <button
                key={`${group.title}-${item.label}`}
                type="button"
                className={styles.swatch}
                onClick={() => copy(item.hex)}
                title={`点击复制 ${item.hex}`}
              >
                <span className={styles.chipColor} style={{ background: item.hex }} />
                <span className={styles.swatchLabel}>{item.label}</span>
                <span className={styles.swatchHex}>{item.hex}</span>
              </button>
            ))}
          </div>
        </Panel>
      ))}
    </ToolLayout>
  )
}
