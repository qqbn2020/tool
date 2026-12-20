import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Loader {
  id: string
  name: string
  hint: string
  html: string
  css: string
}

const KEYFRAMES = `@keyframes ld-spin { to { transform: rotate(360deg); } }
@keyframes ld-pulse { 0%, 100% { transform: scale(0.62); opacity: 0.55; } 50% { transform: scale(1); opacity: 1; } }
@keyframes ld-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: 0.45; } 40% { transform: translateY(-70%); opacity: 1; } }
@keyframes ld-bar { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
@keyframes ld-flip { 0% { transform: rotateY(0); } 50% { transform: rotateY(180deg); } 100% { transform: rotateY(360deg); } }
@keyframes ld-wave { 0%, 100% { height: 22%; opacity: 0.55; } 50% { height: 100%; opacity: 1; } }
@keyframes ld-slide { 0% { transform: translateX(-110%); } 100% { transform: translateX(260%); } }`

const LOADERS: Loader[] = [
  {
    id: 'ring',
    name: '圆环旋转',
    hint: '最通用，边框转圈，成本极低',
    html: '<div class="ld-ring"></div>',
    css: `.ld-ring {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 4px solid var(--ld-track);
  border-top-color: var(--ld-color);
  animation: ld-spin var(--ld-speed) linear infinite;
}`,
  },
  {
    id: 'dual',
    name: '双环反向',
    hint: '两层圆环反向转，适合卡片内加载',
    html: '<div class="ld-dual"></div>',
    css: `.ld-dual {
  position: relative;
  width: 40px;
  height: 40px;
}
.ld-dual::before,
.ld-dual::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid transparent;
  border-top-color: var(--ld-color);
  animation: ld-spin var(--ld-speed) linear infinite;
}
.ld-dual::after {
  inset: 8px;
  border-top-color: transparent;
  border-bottom-color: var(--ld-color);
  animation-direction: reverse;
  animation-duration: calc(var(--ld-speed) * 1.35);
}`,
  },
  {
    id: 'dots',
    name: '三点跳动',
    hint: '聊天、提交等轻量场景',
    html: '<div class="ld-dots"><span></span><span></span><span></span></div>',
    css: `.ld-dots {
  display: flex;
  gap: 8px;
}
.ld-dots span {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ld-color);
  animation: ld-bounce var(--ld-speed) ease-in-out infinite;
}
.ld-dots span:nth-child(2) { animation-delay: 0.15s; }
.ld-dots span:nth-child(3) { animation-delay: 0.3s; }`,
  },
  {
    id: 'pulse',
    name: '圆点脉冲',
    hint: '呼吸式缩放，适合状态指示',
    html: '<div class="ld-pulse"></div>',
    css: `.ld-pulse {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--ld-color);
  animation: ld-pulse var(--ld-speed) ease-in-out infinite;
}`,
  },
  {
    id: 'bars',
    name: '柱状律动',
    hint: '五根柱子依次伸缩',
    html: '<div class="ld-bars"><span></span><span></span><span></span><span></span><span></span></div>',
    css: `.ld-bars {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 36px;
}
.ld-bars span {
  width: 6px;
  height: 100%;
  border-radius: 3px;
  background: var(--ld-color);
  transform-origin: bottom;
  animation: ld-bar var(--ld-speed) ease-in-out infinite;
}
.ld-bars span:nth-child(2) { animation-delay: 0.1s; }
.ld-bars span:nth-child(3) { animation-delay: 0.2s; }
.ld-bars span:nth-child(4) { animation-delay: 0.3s; }
.ld-bars span:nth-child(5) { animation-delay: 0.4s; }`,
  },
  {
    id: 'flip',
    name: '方块翻转',
    hint: '3D 翻转，活泼但不吵',
    html: '<div class="ld-flip"></div>',
    css: `.ld-flip {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: var(--ld-color);
  animation: ld-flip calc(var(--ld-speed) * 2) ease-in-out infinite;
}`,
  },
  {
    id: 'grid',
    name: '九宫格',
    hint: '方点呼吸，适合网格类界面',
    html: '<div class="ld-grid"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>',
    css: `.ld-grid {
  display: grid;
  grid-template-columns: repeat(3, 10px);
  gap: 4px;
}
.ld-grid span {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: var(--ld-color);
  animation: ld-pulse var(--ld-speed) ease-in-out infinite;
}
.ld-grid span:nth-child(2n) { animation-delay: 0.12s; }
.ld-grid span:nth-child(3n) { animation-delay: 0.24s; }`,
  },
  {
    id: 'wave',
    name: '声波',
    hint: '高度波动，语音、音频场景',
    html: '<div class="ld-wave"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>',
    css: `.ld-wave {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 36px;
}
.ld-wave span {
  width: 5px;
  height: 30%;
  border-radius: 2px;
  background: var(--ld-color);
  animation: ld-wave var(--ld-speed) ease-in-out infinite;
}
.ld-wave span:nth-child(2) { animation-delay: 0.08s; }
.ld-wave span:nth-child(3) { animation-delay: 0.16s; }
.ld-wave span:nth-child(4) { animation-delay: 0.24s; }
.ld-wave span:nth-child(5) { animation-delay: 0.32s; }
.ld-wave span:nth-child(6) { animation-delay: 0.4s; }
.ld-wave span:nth-child(7) { animation-delay: 0.48s; }`,
  },
  {
    id: 'progress',
    name: '不确定进度条',
    hint: '顶部或页面内的长条加载',
    html: '<div class="ld-progress"></div>',
    css: `.ld-progress {
  position: relative;
  width: 120px;
  height: 6px;
  border-radius: 3px;
  background: var(--ld-track);
  overflow: hidden;
}
.ld-progress::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 40%;
  border-radius: 3px;
  background: var(--ld-color);
  animation: ld-slide calc(var(--ld-speed) * 1.6) ease-in-out infinite;
}`,
  },
  {
    id: 'conic',
    name: '环形进度',
    hint: '锥形渐变加遮罩，类似上传进度',
    html: '<div class="ld-conic"></div>',
    css: `.ld-conic {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: conic-gradient(var(--ld-color) 0 70%, var(--ld-track) 0);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 0);
  mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 0);
  animation: ld-spin var(--ld-speed) linear infinite;
}`,
  },
]

const BASE_VARS = (color: string, speed: string) => `.loader {
  --ld-color: ${color};
  --ld-track: color-mix(in srgb, ${color} 16%, transparent);
  --ld-speed: ${speed};
}`

export default function CssLoadersTool() {
  const toast = useToast()
  const [color, setColor] = useState('#6366f1')
  const [speed, setSpeed] = useState('1s')
  const [scale, setScale] = useState(100)
  const [active, setActive] = useState('ring')

  const current = LOADERS.find((item) => item.id === active) ?? LOADERS[0]

  const css = useMemo(
    () => `${BASE_VARS(color, speed)}\n\n${KEYFRAMES}\n\n${current.css}`,
    [color, speed, current],
  )

  const frameStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 96,
    position: 'relative',
  } as CSSProperties

  const vars = {
    '--ld-color': color,
    '--ld-track': `color-mix(in srgb, ${color} 16%, transparent)`,
    '--ld-speed': speed,
  } as CSSProperties

  return (
    <ToolLayout
      title="CSS 加载动画"
      description="10 种纯 CSS 加载动画，调好颜色和速度后直接复制，无需图片与 JS"
    >
      <style>{`${KEYFRAMES}\n${LOADERS.map(item => item.css).join('\n')}`}</style>

      <Panel title="全局参数" action={<span className="chip">{LOADERS.length} 种</span>}>
        <div className="grid2">
          <Field label="主色" hint="支持 #hex / rgb / hsl">
            <Input value={color} onChange={setColor} placeholder="#6366f1" />
          </Field>
          <Field label="单周期时长">
            <Select
              value={speed}
              onChange={setSpeed}
              options={[
                { value: '0.6s', label: '0.6s（很快）' },
                { value: '0.8s', label: '0.8s' },
                { value: '1s', label: '1s（推荐）' },
                { value: '1.4s', label: '1.4s' },
                { value: '2s', label: '2s（舒缓）' },
              ]}
            />
          </Field>
        </div>
        <Field label={`预览缩放 ${scale}%`} hint="只影响预览，代码里请按设计稿改尺寸">
          <input
            type="range"
            min={60}
            max={160}
            step={5}
            value={scale}
            onChange={event => setScale(Number(event.target.value))}
            style={{ width: '100%' }}
          />
        </Field>
      </Panel>

      <Panel title="选择动画">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 10,
          }}
        >
          {LOADERS.map(loader => (
            <button
              key={loader.id}
              type="button"
              onClick={() => setActive(loader.id)}
              style={{
                cursor: 'pointer',
                textAlign: 'center',
                padding: '12px 8px',
                borderRadius: 'var(--radius-md)',
                border: `1px solid ${loader.id === active ? 'var(--accent)' : 'var(--border)'}`,
                background: loader.id === active ? 'color-mix(in srgb, var(--accent) 10%, var(--surface))' : 'var(--surface-2)',
                color: 'var(--text)',
              }}
            >
              <div style={frameStyle}>
                <div style={{ ...vars, transform: `scale(${scale / 100})` }}>
                  <div dangerouslySetInnerHTML={{ __html: loader.html }} />
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{loader.name}</div>
              <div className="faint" style={{ fontSize: 11, marginTop: 2 }}>{loader.id}</div>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title={`${current.name} · 代码`} action={<span className="chip">{current.hint}</span>}>
        <ResultBox value={css} rows={18} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(css)
              toast(ok ? '已复制 CSS' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 CSS
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(current.html)
              toast(ok ? '已复制 HTML' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 HTML
          </Button>
        </div>
      </Panel>

      <Panel title="使用提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>动画只改 `transform` 与 `opacity` 时走合成层，不会触发重排，长列表页也稳。</li>
          <li>`--ld-track` 用 `color-mix` 从主色派生，换主色时底环自动跟着变浅，不用手调。</li>
          <li>系统开了「减少动态效果」时，建议加 `@media (prefers-reduced-motion: reduce)` 把 `animation-duration` 拉长或改成静态指示。</li>
          <li>加载超过 1 秒的界面最好配文案（「正在加载…」），别只留一个转圈。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
