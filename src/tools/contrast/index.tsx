import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import styles from './contrast.module.css'

function normalizeHex(input: string): string | null {
  let text = input.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(text)) text = text.split('').map((char) => char + char).join('')
  if (/^[0-9a-fA-F]{6}$/.test(text)) return `#${text.toLowerCase()}`
  return null
}

function luminance(hex: string): number {
  const value = hex.replace('#', '')
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255)
  const [r, g, b] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4),
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = luminance(foreground)
  const l2 = luminance(background)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export default function ContrastTool() {
  const [fg, setFg] = useState('#4f46e5')
  const [bg, setBg] = useState('#ffffff')

  const fgValid = normalizeHex(fg)
  const bgValid = normalizeHex(bg)

  const { ratio, checks } = useMemo(() => {
    if (!fgValid || !bgValid) return { ratio: 0, checks: [] as { label: string; threshold: number; pass: boolean }[] }
    const value = contrastRatio(fgValid, bgValid)
    return {
      ratio: value,
      checks: [
        { label: '正文 AA（≥ 4.5）', threshold: 4.5, pass: value >= 4.5 },
        { label: '正文 AAA（≥ 7）', threshold: 7, pass: value >= 7 },
        { label: '大字号 AA（≥ 3）', threshold: 3, pass: value >= 3 },
        { label: '大字号 AAA（≥ 4.5）', threshold: 4.5, pass: value >= 4.5 },
        { label: '图形与 UI 组件（≥ 3）', threshold: 3, pass: value >= 3 },
      ],
    }
  }, [fgValid, bgValid])

  return (
    <ToolLayout
      title="颜色对比度检查"
      description="按 WCAG 2.1 相对亮度公式算对比度，判断文字在任何底色上是否够清楚"
    >
      <Panel title="颜色">
        <div className={styles.fields}>
          <Field label="前景色（文字）">
            <div className={styles.pickerRow}>
              <input
                type="color"
                className={styles.picker}
                value={fgValid ?? '#000000'}
                onChange={(event) => setFg(event.target.value)}
                aria-label="前景色选择"
              />
              <Input value={fg} onChange={setFg} ariaLabel="前景色十六进制" />
            </div>
          </Field>
          <Field label="背景色">
            <div className={styles.pickerRow}>
              <input
                type="color"
                className={styles.picker}
                value={bgValid ?? '#ffffff'}
                onChange={(event) => setBg(event.target.value)}
                aria-label="背景色选择"
              />
              <Input value={bg} onChange={setBg} ariaLabel="背景色十六进制" />
            </div>
          </Field>
        </div>
        <div className={styles.swapRow}>
          <button
            type="button"
            className="chip"
            onClick={() => {
              setFg(bg)
              setBg(fg)
            }}
          >
            交换前景 / 背景
          </button>
          {['#ffffff', '#0f172a', '#f43f5e', '#10b981'].map((color) => (
            <button key={color} type="button" className="chip" onClick={() => setBg(color)}>
              背景 {color}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="对比度">
        {!fgValid || !bgValid ? (
          <div className={styles.error}>请填写合法的十六进制颜色，例如 #4f46e5 或 #fff</div>
        ) : (
          <>
            <div className={styles.ratioRow}>
              <span className={styles.ratio}>{ratio.toFixed(2)} : 1</span>
              <span className={ratio >= 4.5 ? styles.ok : styles.bad}>
                {ratio >= 7 ? 'AAA 级' : ratio >= 4.5 ? 'AA 级' : ratio >= 3 ? '仅大字号可用' : '对比度不足'}
              </span>
            </div>
            <div
              className={styles.preview}
              style={{ background: bgValid, color: fgValid }}
            >
              <div className={styles.previewLarge}>大标题 Aa 24px</div>
              <div className={styles.previewText}>
                正文示例：所有计算都在浏览器本地完成，数据不会上传服务器。中文与 English 混排也要看得清。
              </div>
              <div className={styles.previewSmall}>小字说明 12px · 对比度低时最容易读不清</div>
            </div>
            <div className={styles.checks}>
              {checks.map((check) => (
                <div key={check.label} className={styles.checkItem}>
                  <span className={check.pass ? styles.pass : styles.fail}>{check.pass ? '✓' : '✕'}</span>
                  <span>{check.label}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
