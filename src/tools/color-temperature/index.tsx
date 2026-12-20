import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

type Mode = 'k2rgb' | 'rgb2k'

/** Tanner Helland 的黑体辐射近似，误差对 UI 用途足够（1900K–15000K） */
const kelvinToRgb = (kelvin: number) => {
  const temp = Math.min(15000, Math.max(1000, kelvin)) / 100
  let r: number
  let g: number
  let b: number

  if (temp <= 66) {
    r = 255
    g = 99.4708025861 * Math.log(temp) - 161.1195681661
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492)
  }

  if (temp >= 66) b = 255
  else if (temp <= 19) b = 0
  else b = 138.5177312231 * Math.log(temp - 10) - 305.0447927307

  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)))
  return { r: clamp(r), g: clamp(g), b: clamp(b) }
}

const kelvinName = (kelvin: number) => {
  if (kelvin < 2000) return '烛光 / 火光'
  if (kelvin < 3000) return '暖黄（白炽灯）'
  if (kelvin < 4000) return '暖白（卤素 / 卧室灯）'
  if (kelvin < 5000) return '自然白（清晨 / 傍晚）'
  if (kelvin < 6000) return '正白（正午阳光约 5500K）'
  if (kelvin < 7000) return '冷白（阴天）'
  if (kelvin < 9000) return '偏蓝（蓝天）'
  return '明显偏蓝（深蓝天空）'
}

const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0')).join('').toUpperCase()}`

const swatch = (kelvin: number) => {
  const color = kelvinToRgb(kelvin)
  return rgbToHex(color.r, color.g, color.b)
}

const SOURCES: [string, string][] = [  ['蜡烛', '1850K'],
  ['白炽灯', '2700K'],
  ['暖白 LED', '3000K'],
  ['卤素射灯', '3200K'],
  ['黄金时刻', '3500K'],
  ['正午阳光', '5500K'],
  ['阴天天空', '6500K'],
  ['手机屏幕（默认）', '6500K'],
  ['夏日正午', '7000K'],
  ['蓝天散射', '10000K'],
]

export default function ColorTemperatureTool() {
  const [mode, setMode] = useState<Mode>('k2rgb')
  const [kelvin, setKelvin] = useState('5500')
  const [hex, setHex] = useState('#FFFFFF')

  const out = useMemo(() => {
    if (mode === 'k2rgb') {
      const k = Math.max(1000, Math.min(15000, Number(kelvin) || 5500))
      const rgb = kelvinToRgb(k)
      const hexValue = rgbToHex(rgb.r, rgb.g, rgb.b)
      return {
        k,
        rgb,
        hex: hexValue,
        name: kelvinName(k),
        text: `色温 ${k} K（${kelvinName(k)}）
RGB  rgb(${rgb.r}, ${rgb.g}, ${rgb.b})
HEX  ${hexValue}
CSS  color: ${hexValue};
对比度参考：在白底 (#FFFFFF) 上，此颜色对浅色文字的对比度需单独用「颜色对比度」工具核算。`,
        error: '',
      }
    }
    const clean = hex.trim().replace('#', '')
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return { k: 0, rgb: { r: 0, g: 0, b: 0 }, hex: hex.toUpperCase(), name: '', text: '', error: '请输入 6 位十六进制颜色，如 #FFD9A0' }
    }
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    // 粗略反推：以红蓝比估算色温（仅适合接近黑体轨迹的暖白光）
    const ratio = b === 0 ? 0 : r / Math.max(1, b)
    const estimate = ratio > 1.6 ? 1800 : ratio > 1.4 ? 2400 : ratio > 1.2 ? 3200 : ratio > 1.05 ? 4200 : ratio > 0.95 ? 5500 : ratio > 0.85 ? 6800 : ratio > 0.7 ? 8500 : 11000
    return {
      k: estimate,
      rgb: { r, g, b },
      hex: `#${clean.toUpperCase()}`,
      name: kelvinName(estimate),
      error: '',
      text: `颜色 ${rgbToHex(r, g, b)} = rgb(${r}, ${g}, ${b})
估算色温 ≈ ${estimate} K（${kelvinName(estimate)}）
说明：这是按红/蓝比重做的粗略反推，仅适用于接近黑体轨迹的暖白光；彩色（如纯绿）没有对应色温。`,
    }
  }, [hex, kelvin, mode])

  const toast = useToast()

  return (
    <ToolLayout title="色温与 RGB 换算" description="色温越低越偏橙、越高越偏蓝；做暗色主题的「暖光」或摄影白平衡时，先看数值再看眼睛">
      <Panel title="模式">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'k2rgb', label: '色温 → 颜色' },
              { value: 'rgb2k', label: '颜色 → 色温' },
            ]}
          />
          {mode === 'k2rgb' ? (
            <>
              <Field label="色温（K）" inline hint="1000–15000">
                <Input value={kelvin} onChange={setKelvin} type="number" min={1000} max={15000} step={100} ariaLabel="色温" style={{ width: 140 }} />
              </Field>
              <div style={{ minWidth: 260, flex: 1 }}>
                <Range
                  value={Math.min(15000, Math.max(1000, Number(kelvin) || 5500))}
                  onChange={(value) => setKelvin(String(value))}
                  min={1000}
                  max={15000}
                  step={100}
                  ariaLabel="色温滑块"
                />
              </div>
            </>
          ) : (
            <Field label="颜色（HEX）" inline>
              <Input value={hex} onChange={setHex} ariaLabel="颜色" style={{ width: 160 }} />
            </Field>
          )}
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(mode === 'k2rgb' ? out.hex : String(out.k))
              toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {out.error ? (
          <p style={{ color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <div className="row" style={{ gap: 18, alignItems: 'center', marginBottom: 12 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 'var(--radius-md)',
                  background: out.hex,
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              />
              <div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 600 }}>{out.hex}</div>
                <div className="mono faint">rgb({out.rgb.r}, {out.rgb.g}, {out.rgb.b})</div>
                <div className="faint" style={{ fontSize: 13, marginTop: 4 }}>{out.name}</div>
              </div>
            </div>
            <ResultBox value={out.text} rows={6} />
          </>
        )}
      </Panel>

      <Panel title="常见光源">
        <table className="data-table">
          <tbody>
            {SOURCES.map(([name, value]) => (
              <tr key={name}>
                <td style={{ width: 220 }}>{name}</td>
                <td className="mono">{value}</td>
                <td style={{ width: 60 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: swatch(Number(value.replace('K', ''))),
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
