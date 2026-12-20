import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './css-pattern.module.css'

type Pattern = 'stripe' | 'vertical' | 'grid' | 'dots' | 'checker' | 'cross'

const PATTERNS: { value: Pattern; label: string }[] = [
  { value: 'stripe', label: '斜条纹' },
  { value: 'vertical', label: '竖条纹' },
  { value: 'grid', label: '网格' },
  { value: 'dots', label: '圆点' },
  { value: 'checker', label: '棋盘' },
  { value: 'cross', label: '十字' },
]

function build(pattern: Pattern, colorA: string, colorB: string, size: number, angle: number) {
  const half = Math.max(1, Math.round(size / 2))
  const thin = Math.max(1, Math.round(size / 20))
  switch (pattern) {
    case 'stripe':
      return {
        color: colorB,
        image: `repeating-linear-gradient(${angle}deg, ${colorA} 0 ${half}px, ${colorB} ${half}px ${size}px)`,
        size: 'auto',
      }
    case 'vertical':
      return {
        color: colorB,
        image: `repeating-linear-gradient(90deg, ${colorA} 0 ${half}px, ${colorB} ${half}px ${size}px)`,
        size: 'auto',
      }
    case 'grid':
      return {
        color: colorB,
        image: `linear-gradient(${colorA} ${thin}px, transparent ${thin}px), linear-gradient(90deg, ${colorA} ${thin}px, transparent ${thin}px)`,
        size: `${size}px ${size}px`,
      }
    case 'dots':
      return {
        color: colorB,
        image: `radial-gradient(${colorA} ${Math.max(1, Math.round(size / 5))}px, transparent ${Math.max(1, Math.round(size / 5))}px)`,
        size: `${size}px ${size}px`,
      }
    case 'checker':
      return {
        color: colorB,
        image: `conic-gradient(${colorA} 0 25%, transparent 0 50%, ${colorA} 0 75%, transparent 0)`,
        size: `${size}px ${size}px`,
      }
    case 'cross':
      return {
        color: colorB,
        image: `linear-gradient(${colorA} ${thin}px, transparent ${thin}px), linear-gradient(90deg, ${colorA} ${thin}px, transparent ${thin}px)`,
        size: `${size}px ${size}px`,
      }
    default:
      return { color: colorB, image: 'none', size: 'auto' }
  }
}

export default function CssPatternTool() {
  const [pattern, setPattern] = useState<Pattern>('stripe')
  const [colorA, setColorA] = useState('#6366f1')
  const [colorB, setColorB] = useState('#f8fafc')
  const [size, setSize] = useState(20)
  const [angle, setAngle] = useState(45)
  const toast = useToast()

  const style = useMemo(() => build(pattern, colorA, colorB, size, angle), [pattern, colorA, colorB, size, angle])

  const css = `background-color: ${style.color};
background-image: ${style.image};
background-size: ${style.size};`

  const previewStyle = {
    backgroundColor: style.color,
    backgroundImage: style.image,
    backgroundSize: style.size,
  }

  return (
    <ToolLayout title="CSS 背景图案" description="纯 CSS 生成重复背景图案，不依赖图片，直接复制进项目">
      <Panel title="图案">
        <Segmented value={pattern} onChange={setPattern} options={PATTERNS} />
        <div className={styles.fields}>
          <Field label="颜色 A">
            <div className={styles.colorRow}>
              <input
                type="color"
                value={colorA}
                onChange={(event) => setColorA(event.target.value)}
                aria-label="颜色 A"
                className={styles.swatch}
              />
              <Input value={colorA} onChange={setColorA} ariaLabel="颜色 A 十六进制" />
            </div>
          </Field>
          <Field label="颜色 B（底色）">
            <div className={styles.colorRow}>
              <input
                type="color"
                value={colorB}
                onChange={(event) => setColorB(event.target.value)}
                aria-label="颜色 B"
                className={styles.swatch}
              />
              <Input value={colorB} onChange={setColorB} ariaLabel="颜色 B 十六进制" />
            </div>
          </Field>
        </div>
        <div className={styles.fields}>
          <Field label={`尺寸 ${size}px`}>
            <Range value={size} onChange={setSize} min={6} max={80} step={1} ariaLabel="图案尺寸" />
          </Field>
          {(pattern === 'stripe' || pattern === 'vertical') && (
            <Field label={`角度 ${angle}°`}>
              <Range value={angle} onChange={setAngle} min={0} max={180} step={5} ariaLabel="条纹角度" />
            </Field>
          )}
        </div>
      </Panel>

      <Panel
        title="实时预览"
        action={
          <Button
            onClick={async () => {
              if (await copyText(css)) toast('已复制 CSS', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制 CSS
          </Button>
        }
      >
        <div className={styles.preview} style={previewStyle} />
        <pre className={styles.code}>{css}</pre>
      </Panel>
    </ToolLayout>
  )
}
