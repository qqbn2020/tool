import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Hsl {
  h: number
  s: number
  l: number
}

const toHex = (hsl: Hsl): string => {
  const h = ((hsl.h % 360) + 360) % 360
  const s = Math.min(1, Math.max(0, hsl.s))
  const l = Math.min(1, Math.max(0, hsl.l))
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const base =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return (
    '#' +
    base
      .map((value) => Math.round((value + m) * 255).toString(16).padStart(2, '0'))
      .join('')
  )
}

const fromHex = (text: string): Hsl | null => {
  const match = text.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!match) return null
  const raw = match[1].length === 3 ? match[1].split('').map((char) => char + char).join('') : match[1]
  const r = Number.parseInt(raw.slice(0, 2), 16) / 255
  const g = Number.parseInt(raw.slice(2, 4), 16) / 255
  const b = Number.parseInt(raw.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const delta = max - min
  if (delta === 0) return { h: 0, s: 0, l }
  const s = delta / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (max === r) h = 60 * (((g - b) / delta) % 6)
  else if (max === g) h = 60 * ((b - r) / delta + 2)
  else h = 60 * ((r - g) / delta + 4)
  return { h: (h + 360) % 360, s, l }
}

const shift = (base: Hsl, degree: number): Hsl => ({ ...base, h: base.h + degree })

export default function ColorHarmonyTool() {
  const [hex, setHex] = useState('#2563eb')
  const toast = useToast()

  const out = useMemo(() => {
    const base = fromHex(hex)
    if (!base) return null
    const groups = [
      { name: '互补色', colors: [base, shift(base, 180)] },
      { name: '类似色', colors: [shift(base, -30), base, shift(base, 30)] },
      { name: '三角配色', colors: [base, shift(base, 120), shift(base, 240)] },
      { name: '四角配色', colors: [base, shift(base, 90), shift(base, 180), shift(base, 270)] },
      { name: '分裂互补', colors: [base, shift(base, 150), shift(base, 210)] },
      {
        name: '单色明度阶',
        colors: [0.85, 0.7, 0.58, base.l, 0.42, 0.3, 0.2].map((l) => ({ ...base, l })),
      },
    ].map((group) => ({ name: group.name, colors: group.colors.map((color) => toHex(color)) }))
    const variables = [
      `--color-500: ${toHex(base)};`,
      `--color-300: ${toHex({ ...base, l: Math.min(0.9, base.l + 0.2) })};`,
      `--color-700: ${toHex({ ...base, l: Math.max(0.12, base.l - 0.18) })};`,
      `--color-accent: ${toHex(shift(base, 180))};`,
    ].join('\n')
    return { base: toHex(base), groups, variables }
  }, [hex])

  return (
    <ToolLayout title="配色方案生成" description="只有一个品牌色时的救急工具：点出整套色板，直接抄进 CSS 变量">
      <Panel title="基色">
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="十六进制" inline hint="选色器只管取色，hex 才算数">
            <Input value={hex} onChange={setHex} placeholder="#2563eb" ariaLabel="基色" />
          </Field>
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#2563eb'}
            onChange={(event) => setHex(event.target.value)}
            style={{ width: 48, height: 36, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)' }}
            aria-label="取色"
          />
          <Button variant="ghost" onClick={() => copyText(out?.variables ?? '').then((ok) => toast(ok ? '已复制 CSS 变量' : '复制失败', ok ? 'success' : 'error'))}>
            复制 CSS 变量
          </Button>
        </div>
        {!out && <p className="faint" style={{ marginTop: 10, color: 'var(--danger)' }}>请输入 3 位或 6 位十六进制颜色</p>}
      </Panel>

      {out && (
        <>
          {out.groups.map((group) => (
            <Panel key={group.name} title={group.name}>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                {group.colors.map((color, index) => (
                  <button
                    key={`${group.name}-${color}-${index}`}
                    onClick={() => copyText(color).then((ok) => toast(ok ? `已复制 ${color}` : '复制失败', ok ? 'success' : 'error'))}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: 0,
                      overflow: 'hidden',
                      background: 'var(--surface-2)',
                      cursor: 'pointer',
                      width: 96,
                    }}
                    title={`点击复制 ${color}`}
                  >
                    <div style={{ height: 56, background: color }} />
                    <div className="mono" style={{ fontSize: 12, padding: '6px 0' }}>{color}</div>
                  </button>
                ))}
              </div>
            </Panel>
          ))}
          <Panel title="可直接用的 CSS 变量">
            <pre className="mono" style={{ margin: 0, fontSize: 13, lineHeight: 1.9 }}>{out.variables}</pre>
            <p className="faint" style={{ marginTop: 10 }}>
              基色 {out.base}：主色取 500，浅色 300 用于 hover 背景，深色 700 用于按下态，
              强调色是互补色。要保证文字可读，正文别直接用 500 当背景配白字，先用对比度工具验一下。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
