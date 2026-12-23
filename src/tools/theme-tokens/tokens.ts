/**
 * 从主色生成色阶 + 语义化 CSS 变量（light / dark），并算 WCAG 对比度。
 * 全部在 HSL 空间做明度插值，输出 sRGB hex。
 */

export interface ThemeOptions {
  primary: string
  /** 圆角，例如 8px */
  radius: number
  /** 是否把深色主题放在 [data-theme="dark"] 里 */
  darkSelector: 'media' | 'attribute'
}

export interface ContrastCheck {
  name: string
  fg: string
  bg: string
  ratio: number
  level: 'AA+' | 'AA' | 'AA 大字号' | '不达标'
}

export interface ThemeResult {
  css: string
  checks: ContrastCheck[]
  scale: { step: number; hex: string }[]
  warnings: string[]
}

interface Rgb {
  r: number
  g: number
  b: number
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function parseHex(input: string): Rgb {
  const clean = input.trim().replace(/^#/, '')
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error('颜色格式不对，请填 #rrggbb 或 #rgb')
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  }
}

export const toHex = (rgb: Rgb): string => {
  const part = (value: number) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')
  return '#' + part(rgb.r) + part(rgb.g) + part(rgb.b)
}

const rgbToHsl = ({ r, g, b }: Rgb): { h: number; s: number; l: number } => {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l: l * 100 }
  const s = d / (1 - Math.abs(2 * l - 1))
  let h: number
  if (max === rn) h = ((gn - bn) / d) % 6
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  h *= 60
  if (h < 0) h += 360
  return { h, s: s * 100, l: l * 100 }
}

const hslToRgb = (h: number, s: number, l: number): Rgb => {
  const sn = clamp(s, 0, 100) / 100
  const ln = clamp(l, 0, 100) / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let rgb: [number, number, number] = [0, 0, 0]
  if (hp < 1) rgb = [c, x, 0]
  else if (hp < 2) rgb = [x, c, 0]
  else if (hp < 3) rgb = [0, c, x]
  else if (hp < 4) rgb = [0, x, c]
  else if (hp < 5) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  const m = ln - c / 2
  return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 }
}

const luminance = ({ r, g, b }: Rgb): number => {
  const channel = (value: number) => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export const contrastRatio = (a: Rgb, b: Rgb): number => {
  const la = luminance(a)
  const lb = luminance(b)
  const light = Math.max(la, lb)
  const dark = Math.min(la, lb)
  return (light + 0.05) / (dark + 0.05)
}

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
/** 每个色阶的目标明度（以 500 为基准色） */
const STEP_LIGHTNESS: Record<number, number> = {
  50: 97,
  100: 94,
  200: 88,
  300: 78,
  400: 66,
  500: 52,
  600: 44,
  700: 36,
  800: 28,
  900: 20,
}

const SATURATION_BOOST: Record<number, number> = {
  50: 0.55,
  100: 0.65,
  200: 0.75,
  300: 0.85,
  400: 0.95,
  500: 1,
  600: 0.95,
  700: 0.9,
  800: 0.85,
  900: 0.8,
}

export function buildTheme(options: ThemeOptions): ThemeResult {
  const warnings: string[] = []
  const rgb = parseHex(options.primary)
  const { h, s } = rgbToHsl(rgb)
  const primary = toHex(rgb)
  const scale: { step: number; hex: string }[] = STEPS.map((step) => {
    if (step === 500) return { step, hex: primary }
    const lightness = STEP_LIGHTNESS[step]
    const saturation = clamp(s * SATURATION_BOOST[step], 6, 100)
    return { step, hex: toHex(hslToRgb(h, saturation, lightness)) }
  })
  const get = (step: number) => scale.find((item) => item.step === step)?.hex ?? primary

  const neutralHue = h
  const neutral = (lightness: number, saturation = 8) => toHex(hslToRgb(neutralHue, saturation, lightness))

  const light = {
    bg: '#ffffff',
    surface: neutral(98, 10),
    surfaceAlt: neutral(95, 10),
    border: neutral(88, 12),
    text: neutral(18, 12),
    textMuted: neutral(46, 10),
    primary: get(600),
    primaryHover: get(700),
    onPrimary: '#ffffff',
    ring: get(400),
    danger: '#dc2626',
    success: '#16a34a',
  }

  const dark = {
    bg: neutral(10, 14),
    surface: neutral(14, 14),
    surfaceAlt: neutral(19, 12),
    border: neutral(28, 10),
    text: neutral(96, 8),
    textMuted: neutral(70, 10),
    primary: get(400),
    primaryHover: get(300),
    onPrimary: neutral(12, 14),
    ring: get(300),
    danger: '#f87171',
    success: '#4ade80',
  }

  const lines: string[] = ['/* 由主色 ' + primary + ' 生成 */', ':root {']
  STEPS.forEach((step) => lines.push('  --color-primary-' + step + ': ' + get(step) + ';'))
  lines.push('  --radius: ' + Math.max(0, Math.round(options.radius)) + 'px;')
  Object.entries(light).forEach(([key, value]) => lines.push('  --' + kebab(key) + ': ' + value + ';'))
  lines.push('}')
  lines.push('')

  const darkLines: string[] = []
  Object.entries(dark).forEach(([key, value]) => darkLines.push('  --' + kebab(key) + ': ' + value + ';'))
  if (options.darkSelector === 'media') {
    lines.push('@media (prefers-color-scheme: dark) {', ':root {')
    lines.push(...darkLines.map((line) => '  ' + line))
    lines.push('}', '}')
  } else {
    lines.push('[data-theme="dark"] {', ...darkLines, '}')
  }

  const checks: ContrastCheck[] = []
  const check = (name: string, fgHex: string, bgHex: string) => {
    const ratio = contrastRatio(parseHex(fgHex), parseHex(bgHex))
    const level: ContrastCheck['level'] = ratio >= 7 ? 'AA+' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA 大字号' : '不达标'
    checks.push({ name, fg: fgHex, bg: bgHex, ratio: Math.round(ratio * 100) / 100, level })
  }
  check('正文 / 背景（light）', light.text, light.bg)
  check('次要文字 / 背景（light）', light.textMuted, light.bg)
  check('主色按钮文字 / 主色（light）', light.onPrimary, light.primary)
  check('正文 / 背景（dark）', dark.text, dark.bg)
  check('次要文字 / 背景（dark）', dark.textMuted, dark.bg)
  check('主色按钮文字 / 主色（dark）', dark.onPrimary, dark.primary)

  if (checks.some((item) => item.level === '不达标')) {
    warnings.push('有配色对比度低于 3:1，正文或按钮文字在浅色屏幕上可能看不清，建议调整主色明度')
  }
  if (s < 12) warnings.push('主色饱和度很低（' + s.toFixed(0) + '%），生成的色阶会接近灰色')

  return { css: lines.join('\n') + '\n', checks, scale, warnings }
}

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
