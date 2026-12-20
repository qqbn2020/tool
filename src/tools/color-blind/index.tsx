import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Matrix = number[][]

/** Machado 2009 简化矩阵（10nm 近似），值域 0–1 线性 RGB */
const MATRICES: { key: string; label: string; matrix: Matrix }[] = [
  { key: 'normal', label: '正常视觉', matrix: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  {
    key: 'protanopia',
    label: '红色盲 Protanopia',
    matrix: [
      [0.567, 0.433, 0],
      [0.558, 0.442, 0],
      [0, 0.242, 0.758],
    ],
  },
  {
    key: 'deuteranopia',
    label: '绿色盲 Deuteranopia',
    matrix: [
      [0.625, 0.375, 0],
      [0.7, 0.3, 0],
      [0, 0.3, 0.7],
    ],
  },
  {
    key: 'tritanopia',
    label: '蓝色盲 Tritanopia',
    matrix: [
      [0.95, 0.05, 0],
      [0, 0.433, 0.567],
      [0, 0.475, 0.525],
    ],
  },
]

const toRgb = (hex: string): [number, number, number] | null => {
  const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim())
  if (!match) return null
  const value = match[1].length === 3 ? match[1].split('').map((char) => char + char).join('') : match[1]
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)]
}

const toHex = (rgb: [number, number, number]): string =>
  `#${rgb.map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')).join('')}`

const simulate = (rgb: [number, number, number], matrix: Matrix): [number, number, number] => [
  rgb[0] * matrix[0][0] + rgb[1] * matrix[0][1] + rgb[2] * matrix[0][2],
  rgb[0] * matrix[1][0] + rgb[1] * matrix[1][1] + rgb[2] * matrix[1][2],
  rgb[0] * matrix[2][0] + rgb[1] * matrix[2][1] + rgb[2] * matrix[2][2],
]

const luminance = (rgb: [number, number, number]): number => {
  const channel = (value: number) => {
    const scaled = value / 255
    return scaled <= 0.03928 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
}

const contrast = (a: [number, number, number], b: [number, number, number]): number => {
  const la = luminance(a)
  const lb = luminance(b)
  const [light, dark] = la > lb ? [la, lb] : [lb, la]
  return (light + 0.05) / (dark + 0.05)
}

const DEFAULT_PALETTE = '#4f46e5, #22c55e, #ef4444, #f59e0b, #0ea5e9, #64748b'

export default function ColorBlindTool() {
  const [base, setBase] = useState('#22c55e')
  const [paletteText, setPaletteText] = useState(DEFAULT_PALETTE)
  const toast = useToast()

  const baseRgb = toRgb(base)

  const palette = useMemo(
    () =>
      paletteText
        .split(/[\s,;、]+/)
        .filter(Boolean)
        .map((item) => ({ raw: item, rgb: toRgb(item) }))
        .filter((item): item is { raw: string; rgb: [number, number, number] } => item.rgb !== null),
    [paletteText],
  )

  const report = useMemo(() => {
    if (palette.length < 2) return []
    const pairs: { a: string; b: string; normal: number; worst: number; worstName: string }[] = []
    for (let i = 0; i < palette.length; i++) {
      for (let j = i + 1; j < palette.length; j++) {
        const normal = contrast(palette[i].rgb, palette[j].rgb)
        let worst = normal
        let worstName = '正常'
        for (const item of MATRICES.slice(1)) {
          const value = contrast(simulate(palette[i].rgb, item.matrix), simulate(palette[j].rgb, item.matrix))
          if (value < worst) {
            worst = value
            worstName = item.label
          }
        }
        pairs.push({ a: palette[i].raw, b: palette[j].raw, normal, worst, worstName })
      }
    }
    return pairs.filter((pair) => pair.worst < 1.5).sort((left, right) => left.worst - right.worst).slice(0, 8)
  }, [palette])

  const cssText = useMemo(() => {
    if (!baseRgb) return ''
    return MATRICES.map((item) => `${item.key}: ${toHex(simulate(baseRgb, item.matrix))}`).join('\n')
  }, [baseRgb])

  return (
    <ToolLayout title="色盲模拟" description="看同一套配色在红色盲、绿色盲、蓝色盲眼里会变成什么样，提前发现撞色">
      <Panel
        title="单色模拟"
        action={
          <Button variant="ghost" onClick={() => copyText(cssText).then((ok) => toast(ok ? '色值已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制四种色值
          </Button>
        }
      >
        <Field label="选一个颜色">
          <input
            type="color"
            value={base}
            onChange={(event) => setBase(event.target.value)}
            aria-label="颜色"
            style={{ width: 64, height: 36, padding: 2, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)' }}
          />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 14 }}>
          {baseRgb &&
            MATRICES.map((item) => {
              const rgb = simulate(baseRgb, item.matrix)
              const hex = toHex(rgb)
              return (
                <div key={item.key} style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', background: 'var(--surface-2)' }}>
                  <div style={{ height: 62, background: hex }} />
                  <div style={{ padding: '7px 10px' }}>
                    <div style={{ fontSize: 12 }}>{item.label}</div>
                    <div className="mono faint" style={{ fontSize: 11.5 }}>{hex}</div>
                  </div>
                </div>
              )
            })}
        </div>
      </Panel>

      <Panel title="调色板对比">
        <TextBox value={paletteText} onChange={setPaletteText} rows={3} placeholder="用逗号或空格分隔多个 #hex" />
        <div style={{ marginTop: 14, overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 120 }}>色块</th>
                {MATRICES.map((item) => (
                  <th key={item.key}>{item.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {palette.map((item) => (
                <tr key={item.raw}>
                  <td className="mono" style={{ fontSize: 12 }}>{item.raw}</td>
                  {MATRICES.map((matrix) => {
                    const hex = toHex(simulate(item.rgb, matrix.matrix))
                    return (
                      <td key={matrix.key}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 26, height: 22, borderRadius: 5, background: hex, border: '1px solid var(--border-strong)' }} />
                          <span className="mono faint" style={{ fontSize: 11.5 }}>{hex}</span>
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="可能撞车的组合">
        {report.length === 0 ? (
          <p className="faint">至少需要两个合法色值；当前配色在三种色盲模拟下对比度都不低于 1.5:1，暂时没有可疑组合。</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>组合</th>
                <th>正常对比度</th>
                <th>最差模拟对比度</th>
                <th>出问题的类型</th>
              </tr>
            </thead>
            <tbody>
              {report.map((pair) => (
                <tr key={`${pair.a}-${pair.b}`}>
                  <td className="mono">{pair.a} ↔ {pair.b}</td>
                  <td className="mono">{pair.normal.toFixed(2)}</td>
                  <td className="mono" style={{ color: 'var(--danger)' }}>{pair.worst.toFixed(2)}</td>
                  <td>{pair.worstName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          对比度低于 1.5:1 基本等于「看着一样」；红绿配色是最常见的翻车场景（如用红/绿只区分成功与失败），最好再叠一层图标或文字。
        </p>
      </Panel>
    </ToolLayout>
  )
}
