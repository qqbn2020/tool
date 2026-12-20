import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Rgb {
  r: number
  g: number
  b: number
}

const parseHex = (raw: string): Rgb | null => {
  const clean = raw.trim().replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((char) => char + char).join('') : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) }
}

const toHex = ({ r, g, b }: Rgb): string =>
  '#' + [r, g, b].map((value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0')).join('')

const rgbToHsl = ({ r, g, b }: Rgb): [number, number, number] => {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const lightness = (max + min) / 2
  if (max === min) return [0, 0, lightness]
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let hue = 0
  if (max === rn) hue = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) hue = ((bn - rn) / delta + 2) / 6
  else hue = ((rn - gn) / delta + 4) / 6
  return [hue * 360, saturation, lightness]
}

const hslToRgb = (hue: number, saturation: number, lightness: number): Rgb => {
  const h = ((hue % 360) + 360) % 360 / 360
  if (saturation === 0) {
    const value = Math.round(lightness * 255)
    return { r: value, g: value, b: value }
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
  return { r: Math.round(channel(h + 1 / 3) * 255), g: Math.round(channel(h) * 255), b: Math.round(channel(h - 1 / 3) * 255) }
}

const luminance = ({ r, g, b }: Rgb): number => {
  const convert = (value: number) => {
    const channel = value / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * convert(r) + 0.7152 * convert(g) + 0.0722 * convert(b)
}

const contrast = (a: Rgb, b: Rgb): number => {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const mix = (from: Rgb, to: Rgb, ratio: number): Rgb => ({
  r: from.r + (to.r - from.r) * ratio,
  g: from.g + (to.g - from.g) * ratio,
  b: from.b + (to.b - from.b) * ratio,
})

export default function CssThemeTool() {
  const [accentRaw, setAccentRaw] = useState('#4f46e5')
  const [mode, setMode] = useState<'dark' | 'light'>('dark')
  const toast = useToast()

  const out = useMemo(() => {
    const accent = parseHex(accentRaw)
    if (!accent) return { error: '请输入 #RRGGBB 或 #RGB 格式的颜色', css: '', rows: [] as [string, string, string][] }
    const [hue, saturation] = rgbToHsl(accent)
    const sat = Math.min(0.9, Math.max(0.35, saturation))
    const tokens: Record<string, Rgb> =
      mode === 'dark'
        ? {
            '--bg': hslToRgb(hue, sat * 0.5, 0.07),
            '--surface': hslToRgb(hue, sat * 0.45, 0.1),
            '--surface-2': hslToRgb(hue, sat * 0.4, 0.14),
            '--surface-3': hslToRgb(hue, sat * 0.36, 0.18),
            '--border': hslToRgb(hue, sat * 0.3, 0.22),
            '--text': hslToRgb(hue, sat * 0.12, 0.95),
            '--text-muted': hslToRgb(hue, sat * 0.2, 0.66),
            '--accent': accent,
            '--accent-hover': mix(accent, { r: 255, g: 255, b: 255 }, 0.18),
          }
        : {
            '--bg': hslToRgb(hue, sat * 0.3, 0.985),
            '--surface': { r: 255, g: 255, b: 255 },
            '--surface-2': hslToRgb(hue, sat * 0.2, 0.97),
            '--surface-3': hslToRgb(hue, sat * 0.22, 0.94),
            '--border': hslToRgb(hue, sat * 0.22, 0.88),
            '--text': hslToRgb(hue, sat * 0.35, 0.14),
            '--text-muted': hslToRgb(hue, sat * 0.16, 0.44),
            '--accent': mix(accent, { r: 0, g: 0, b: 0 }, 0.08),
            '--accent-hover': mix(accent, { r: 0, g: 0, b: 0 }, 0.2),
          }
    const css = [
      `:root[data-theme="${mode}"] {`,
      ...Object.entries(tokens).map(([name, value]) => `  ${name}: ${toHex(value)};`),
      '}',
    ].join('\n')
    const checks: [string, string, string][] = [
      ['正文 / 背景', contrast(tokens['--text'], tokens['--bg']).toFixed(2), '≥ 4.5 达标（AAA 需 7）'],
      ['次要文字 / 背景', contrast(tokens['--text-muted'], tokens['--bg']).toFixed(2), '≥ 4.5 达标'],
      ['主色 / 背景', contrast(tokens['--accent'], tokens['--bg']).toFixed(2), '≥ 3 可作大字与 UI 元素'],
      ['主色上的白字', contrast(tokens['--accent'], { r: 255, g: 255, b: 255 }).toFixed(2), '≥ 4.5 才适合放白字按钮'],
    ]
    return { error: '', css, rows: checks }
  }, [accentRaw, mode])

  return (
    <ToolLayout title="暗色主题生成器" description="从主色推导整套中性色阶，顺带算对比度——省得调完发现正文根本看不清">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'dark', label: '暗色主题' },
              { value: 'light', label: '亮色主题' },
            ]}
          />
        }
      >
        <Field label="主色" hint="通常是按钮 / 链接 / 选中态的颜色">
          <div className="row" style={{ gap: 10, alignItems: 'center' }}>
            <Input value={accentRaw} onChange={setAccentRaw} placeholder="#4f46e5" ariaLabel="主色" />
            <input
              type="color"
              value={parseHex(accentRaw) ? toHex(parseHex(accentRaw) as Rgb) : '#4f46e5'}
              onChange={(event) => setAccentRaw(event.target.value)}
              aria-label="拾色器"
              style={{ width: 44, height: 34, padding: 2, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)' }}
            />
          </div>
        </Field>
        {out.error && <p className="faint" style={{ marginTop: 10 }}>{out.error}</p>}
      </Panel>

      {!out.error && (
        <>
          <Panel
            title="CSS 变量"
            action={
              <Button variant="ghost" onClick={() => copyText(out.css).then((ok) => toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error'))}>
                复制 CSS
              </Button>
            }
          >
            <ResultBox value={out.css} rows={12} />
          </Panel>

          <Panel title="对比度自检">
            <table className="data-table">
              <thead>
                <tr>
                  <th>组合</th>
                  <th style={{ width: 100 }}>对比度</th>
                  <th>判定</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map(([label, value, hint]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td className="mono" style={{ color: Number(value) >= 4.5 ? 'var(--success)' : Number(value) >= 3 ? 'var(--warning)' : 'var(--danger)' }}>{value}:1</td>
                    <td className="faint">{hint}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              暗色主题别用纯黑（#000）打底，用主色混一点的低亮度色，视觉上更柔和、也更少光晕；正文对比度别超过 15:1，太刺眼。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
