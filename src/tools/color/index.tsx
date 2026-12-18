import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './color.module.css'

interface RGB { r: number; g: number; b: number }
interface HSL { h: number; s: number; l: number }

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function hexToRgb(hex: string): RGB | null {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

function rgbToHex({ r, g, b }: RGB): string {
  const to = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase()
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  const l = (max + min) / 2
  let s = 0
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    switch (max) {
      case r: h = ((g - b) / d) % 6; break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h *= 60
    if (h < 0) h += 360
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hslToRgb({ h, s, l }: HSL): RGB {
  s /= 100; l /= 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  }
}

export default function ColorTool() {
  const [hex, setHex] = useState('#2563EB')
  const [r, setR] = useState(37)
  const [g, setG] = useState(99)
  const [b, setB] = useState(235)
  const [h, setH] = useState(221)
  const [s, setS] = useState(84)
  const [l, setL] = useState(53)
  const toast = useToast()

  const fromHex = (value: string) => {
    setHex(value)
    const parsed = hexToRgb(value)
    if (!parsed) return
    setR(parsed.r); setG(parsed.g); setB(parsed.b)
    const hsl = rgbToHsl(parsed)
    setH(hsl.h); setS(hsl.s); setL(hsl.l)
  }

  const fromRgb = (nr: number, ng: number, nb: number) => {
    setR(nr); setG(ng); setB(nb)
    const cur = { r: nr, g: ng, b: nb }
    setHex(rgbToHex(cur))
    const hsl = rgbToHsl(cur)
    setH(hsl.h); setS(hsl.s); setL(hsl.l)
  }

  const fromHsl = (nh: number, ns: number, nl: number) => {
    setH(nh); setS(ns); setL(nl)
    const cur = hslToRgb({ h: nh, s: ns, l: nl })
    setR(cur.r); setG(cur.g); setB(cur.b)
    setHex(rgbToHex(cur))
  }

  const cssRgb = `rgb(${r}, ${g}, ${b})`
  const cssHsl = `hsl(${h}, ${s}%, ${l}%)`
  const preview = hexToRgb(hex) ? hex : cssRgb

  const copy = async (text: string, label: string) => {
    if (await copyText(text)) toast(`${label} 已复制`, 'success')
  }

  return (
    <ToolLayout title="颜色格式转换" description="HEX / RGB / HSL 三者互转，修改任一值其他自动同步">
      <Panel title="预览">
        <div className={styles.previewRow}>
          <div className={styles.swatch} style={{ background: preview }} />
          <div className={styles.previewInfo}>
            <div className="mono">{hex || '—'}</div>
            <div className="muted mono">{cssRgb}</div>
            <div className="muted mono">{cssHsl}</div>
          </div>
        </div>
      </Panel>

      <div className={styles.grid}>
        <Panel title="HEX">
          <div className="row">
            <input value={hex} onChange={(e) => fromHex(e.target.value)} className={styles.input} spellCheck={false} />
            <Button variant="ghost" onClick={() => copy(hex, 'HEX')}>复制</Button>
          </div>
        </Panel>

        <Panel title="RGB">
          <div className={styles.triple}>
            {([['R', r, (v: number) => fromRgb(v, g, b)], ['G', g, (v: number) => fromRgb(r, v, b)], ['B', b, (v: number) => fromRgb(r, g, v)]] as const).map(
              ([label, val, setter]) => (
                <label key={label} className={styles.channel}>
                  <span>{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    value={val}
                    onChange={(e) => setter(clamp(Number(e.target.value) || 0, 0, 255))}
                    className={styles.input}
                  />
                </label>
              ),
            )}
          </div>
          <Button variant="ghost" onClick={() => copy(cssRgb, 'RGB')} style={{ marginTop: 10 }}>
            复制 CSS
          </Button>
        </Panel>

        <Panel title="HSL">
          <div className={styles.triple}>
            {(
              [
                ['H', h, (v: number) => fromHsl(v, s, l), 360],
                ['S', s, (v: number) => fromHsl(h, v, l), 100],
                ['L', l, (v: number) => fromHsl(h, s, v), 100],
              ] as const
            ).map(([label, val, setter, max]) => (
              <label key={label} className={styles.channel}>
                <span>{label}</span>
                <input
                  type="number"
                  min={0}
                  max={max}
                  value={val}
                  onChange={(e) => setter(clamp(Number(e.target.value) || 0, 0, max))}
                  className={styles.input}
                />
              </label>
            ))}
          </div>
          <Button variant="ghost" onClick={() => copy(cssHsl, 'HSL')} style={{ marginTop: 10 }}>
            复制 CSS
          </Button>
        </Panel>
      </div>
    </ToolLayout>
  )
}
