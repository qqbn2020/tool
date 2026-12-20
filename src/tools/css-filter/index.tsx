import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Filters {
  blur: number
  brightness: number
  contrast: number
  saturate: number
  hue: number
  grayscale: number
  sepia: number
  invert: number
  opacity: number
}

const INIT: Filters = { blur: 0, brightness: 100, contrast: 100, saturate: 100, hue: 0, grayscale: 0, sepia: 0, invert: 0, opacity: 100 }

const PRESETS: Array<{ name: string; value: Partial<Filters> }> = [
  { name: '原图', value: {} },
  { name: '黑白', value: { grayscale: 100, contrast: 110 } },
  { name: '老照片', value: { sepia: 65, saturate: 70, contrast: 90 } },
  { name: '冷调', value: { hue: 195, saturate: 130, brightness: 105 } },
  { name: '高对比', value: { contrast: 145, saturate: 115 } },
  { name: '柔光', value: { blur: 1.2, brightness: 112, opacity: 92 } },
  { name: '反色', value: { invert: 100 } },
]

export default function CssFilterTool() {
  const [f, setF] = useState<Filters>(INIT)
  const [target, setTarget] = useState<'photo' | 'text'>('photo')
  const toast = useToast()

  const set = (key: keyof Filters, value: number) => setF((prev) => ({ ...prev, [key]: value }))

  const css = useMemo(() => {
    const parts: string[] = []
    if (f.blur) parts.push(`blur(${f.blur}px)`)
    if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`)
    if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`)
    if (f.saturate !== 100) parts.push(`saturate(${f.saturate}%)`)
    if (f.hue) parts.push(`hue-rotate(${f.hue}deg)`)
    if (f.grayscale) parts.push(`grayscale(${f.grayscale}%)`)
    if (f.sepia) parts.push(`sepia(${f.sepia}%)`)
    if (f.invert) parts.push(`invert(${f.invert}%)`)
    if (f.opacity !== 100) parts.push(`opacity(${f.opacity}%)`)
    return parts.length ? `filter: ${parts.join(' ')};` : 'filter: none;'
  }, [f])

  const rows: Array<[keyof Filters, string, number, number, number, string]> = [
    ['blur', '模糊', 0, 20, 0.1, 'px'],
    ['brightness', '亮度', 0, 200, 1, '%'],
    ['contrast', '对比度', 0, 200, 1, '%'],
    ['saturate', '饱和度', 0, 300, 1, '%'],
    ['hue', '色相旋转', 0, 360, 1, 'deg'],
    ['grayscale', '灰度', 0, 100, 1, '%'],
    ['sepia', '棕褐', 0, 100, 1, '%'],
    ['invert', '反色', 0, 100, 1, '%'],
    ['opacity', '不透明度', 0, 100, 1, '%'],
  ]

  return (
    <ToolLayout title="CSS 滤镜生成器" description="九个滤镜函数叠加的效果直接看，不用改一次代码刷一次页面">
      <Panel
        title="预览"
        action={
          <Segmented
            value={target}
            onChange={(value) => setTarget(value as 'photo' | 'text')}
            options={[
              { value: 'photo', label: '图片感' },
              { value: 'text', label: '文字' },
            ]}
          />
        }
      >
        <div style={{ padding: 20, borderRadius: 'var(--radius-md)', background: '#f1f5f9', display: 'flex', justifyContent: 'center' }}>
          <div style={{ filter: css.replace('filter: ', '').replace(';', ''), transition: 'filter .15s' }}>
            {target === 'photo' ? (
              <div
                style={{
                  width: 320,
                  height: 200,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 40%, #6d28d9 75%, #0891b2 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 15,
                  fontWeight: 600,
                  letterSpacing: 1,
                  boxShadow: '0 12px 30px rgba(15,23,42,.18)',
                }}
              >
                ToolHub · Filter
              </div>
            ) : (
              <div style={{ width: 320, padding: '18px 20px', background: '#fff', borderRadius: 14, color: '#0f172a' }}>
                <div style={{ fontSize: 19, fontWeight: 700 }}>滤镜可以作用在文字上</div>
                <div style={{ fontSize: 13.5, marginTop: 6, color: '#475569', lineHeight: 1.7 }}>
                  比如给卡片加一点 brightness 与 blur 做玻璃拟态，或者给标题加 contrast 让字更利。
                </div>
              </div>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="参数">
        <div className="stack" style={{ gap: 12 }}>
          {rows.map(([key, label, min, max, step, unit]) => (
            <div key={key} className="row" style={{ gap: 12, alignItems: 'center' }}>
              <div style={{ width: 90, fontSize: 13.5, color: 'var(--text-muted)' }}>{label}</div>
              <div style={{ flex: 1 }}>
                <Range value={f[key]} onChange={(value) => set(key, value)} min={min} max={max} step={step} ariaLabel={label} />
              </div>
              <div className="mono" style={{ width: 80, textAlign: 'right', fontSize: 13 }}>{f[key]}{unit}</div>
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 14, gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map((preset) => (
            <Button key={preset.name} variant="ghost" onClick={() => setF({ ...INIT, ...preset.value })}>
              {preset.name}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel
        title="输出"
        action={<Button variant="ghost" onClick={() => copyText(css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={css} rows={3} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          filter 与 backdrop-filter 语法相同；<code className="mono">blur</code> 会产生新的层叠上下文，
          影响 fixed 定位子元素与 overflow 裁切。动画里改 hue-rotate 最省性能（可 GPU 合成），频繁改 blur 会掉帧。
        </p>
      </Panel>
    </ToolLayout>
  )
}
