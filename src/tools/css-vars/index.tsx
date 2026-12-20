import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Tone = 'brand' | 'neutral'

const toRgb = (hex: string): [number, number, number] | null => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!match) return null
  const value = match[1]
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)]
}

const toHex = (rgb: [number, number, number]): string =>
  `#${rgb.map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')).join('')}`

/** 与白色 / 黑色混合，ratio = 0 保持原色，1 变纯白 */
const mix = (base: [number, number, number], target: [number, number, number], ratio: number): [number, number, number] => [
  base[0] + (target[0] - base[0]) * ratio,
  base[1] + (target[1] - base[1]) * ratio,
  base[2] + (target[2] - base[2]) * ratio,
]

const STEPS: [string, number, number][] = [
  ['50', 0.94, 0],
  ['100', 0.86, 0],
  ['200', 0.7, 0],
  ['300', 0.44, 0],
  ['400', 0.2, 0],
  ['500', 0, 0],
  ['600', 0, 0.14],
  ['700', 0, 0.3],
  ['800', 0, 0.46],
  ['900', 0, 0.62],
]

export default function CssVarsTool() {
  const [brand, setBrand] = useState('#4f46e5')
  const [neutral, setNeutral] = useState('#6b7280')
  const [radius, setRadius] = useState('10')
  const [gap, setGap] = useState('4')
  const [fontSize, setFontSize] = useState('16')
  const [prefix, setPrefix] = useState('--')
  const [tone, setTone] = useState<Tone>('brand')
  const toast = useToast()

  const css = useMemo(() => {
    const base = toRgb(tone === 'brand' ? brand : neutral) ?? [79, 70, 229]
    const lines: string[] = [':root {']
    lines.push('  /* 色阶：基色为 500，数字越大越深 */')
    for (const [step, whiten, darken] of STEPS) {
      const color = darken > 0 ? mix(base, [0, 0, 0], darken) : mix(base, [255, 255, 255], whiten)
      lines.push(`  ${prefix}color-${step}: ${toHex(color)};`)
    }
    lines.push('')
    lines.push(`  ${prefix}radius-sm: ${Number(radius) * 0.6}px;`)
    lines.push(`  ${prefix}radius-md: ${radius}px;`)
    lines.push(`  ${prefix}radius-lg: ${Number(radius) * 1.6}px;`)
    lines.push('')
    lines.push(`  ${prefix}space-1: ${gap}px;`)
    lines.push(`  ${prefix}space-2: ${Number(gap) * 2}px;`)
    lines.push(`  ${prefix}space-3: ${Number(gap) * 3}px;`)
    lines.push(`  ${prefix}space-4: ${Number(gap) * 4}px;`)
    lines.push(`  ${prefix}space-6: ${Number(gap) * 6}px;`)
    lines.push('')
    lines.push(`  ${prefix}font-size-xs: ${(Number(fontSize) * 0.75).toFixed(1)}px;`)
    lines.push(`  ${prefix}font-size-sm: ${(Number(fontSize) * 0.875).toFixed(1)}px;`)
    lines.push(`  ${prefix}font-size-base: ${fontSize}px;`)
    lines.push(`  ${prefix}font-size-lg: ${(Number(fontSize) * 1.25).toFixed(1)}px;`)
    lines.push(`  ${prefix}font-size-xl: ${(Number(fontSize) * 1.5).toFixed(1)}px;`)
    lines.push('}')
    return lines.join('\n')
  }, [brand, neutral, radius, gap, fontSize, prefix, tone])

  const swatches = useMemo(() => {
    const base = toRgb(tone === 'brand' ? brand : neutral) ?? [79, 70, 229]
    return STEPS.map(([step, whiten, darken]) => ({
      step,
      color: toHex(darken > 0 ? mix(base, [0, 0, 0], darken) : mix(base, [255, 255, 255], whiten)),
    }))
  }, [brand, neutral, tone])

  return (
    <ToolLayout title="CSS 变量生成" description="填一个主色，自动铺出 10 级色阶与圆角、间距、字号令牌，直接粘进样式表">
      <Panel
        title="设计参数"
        action={
          <Segmented
            value={tone}
            onChange={setTone}
            options={[
              { value: 'brand', label: '用主色' },
              { value: 'neutral', label: '用中性色' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="主色" inline>
            <input
              type="color"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              aria-label="主色"
              style={{ width: 52, height: 34, padding: 2, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)' }}
            />
          </Field>
          <Field label="中性色" inline>
            <input
              type="color"
              value={neutral}
              onChange={(event) => setNeutral(event.target.value)}
              aria-label="中性色"
              style={{ width: 52, height: 34, padding: 2, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)' }}
            />
          </Field>
          <Field label="圆角基准（px）" inline>
            <Input value={radius} onChange={setRadius} type="number" min={0} ariaLabel="圆角" />
          </Field>
          <Field label="间距步长（px）" inline>
            <Input value={gap} onChange={setGap} type="number" min={1} ariaLabel="间距步长" />
          </Field>
          <Field label="基准字号（px）" inline>
            <Input value={fontSize} onChange={setFontSize} type="number" min={8} ariaLabel="基准字号" />
          </Field>
          <Field label="变量前缀" inline>
            <Input value={prefix} onChange={setPrefix} placeholder="--" ariaLabel="前缀" />
          </Field>
        </div>
      </Panel>

      <Panel title="色阶预览">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(84px, 1fr))', gap: 8 }}>
          {swatches.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => copyText(item.color).then((ok) => toast(ok ? `已复制 ${item.color}` : '复制失败', ok ? 'success' : 'error'))}
              style={{
                cursor: 'pointer',
                border: '1px solid var(--border)',
                borderRadius: 8,
                overflow: 'hidden',
                background: 'var(--surface-2)',
                padding: 0,
              }}
            >
              <span style={{ display: 'block', height: 46, background: item.color }} />
              <span className="mono" style={{ display: 'block', fontSize: 11.5, padding: '5px 0', color: 'var(--text-muted)' }}>
                {item.step} · {item.color}
              </span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="生成的 CSS"
        action={
          <Button variant="ghost" onClick={() => copyText(css).then((ok) => toast(ok ? 'CSS 已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制 CSS
          </Button>
        }
      >
        <ResultBox value={css} rows={22} />
        <p className="faint" style={{ marginTop: 10 }}>
          色阶由基色与白 / 黑按比例混合得到，不依赖 color-mix，兼容老浏览器；需要暗色主题时把 50–100 与 700–900 的用途对调即可。
        </p>
      </Panel>
    </ToolLayout>
  )
}
