import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Preset = 'fadeIn' | 'slideUp' | 'slideRight' | 'pop' | 'shake' | 'spin' | 'pulse' | 'bounce' | 'flip' | 'float'

const BODIES: Record<Preset, string> = {
  fadeIn: `  from { opacity: 0; }
  to { opacity: 1; }`,
  slideUp: `  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }`,
  slideRight: `  from { opacity: 0; transform: translateX(-24px); }
  to { opacity: 1; transform: translateX(0); }`,
  pop: `  0% { opacity: 0; transform: scale(0.8); }
  70% { transform: scale(1.04); }
  100% { opacity: 1; transform: scale(1); }`,
  shake: `  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  60% { transform: translateX(-5px); }
  80% { transform: translateX(5px); }`,
  spin: `  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }`,
  pulse: `  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.96); }`,
  bounce: `  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-18px); }
  60% { transform: translateY(-8px); }`,
  flip: `  0% { transform: perspective(600px) rotateY(0deg); }
  100% { transform: perspective(600px) rotateY(180deg); }`,
  float: `  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }`,
}

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'fadeIn', label: '淡入' },
  { value: 'slideUp', label: '上滑进入' },
  { value: 'slideRight', label: '右滑进入' },
  { value: 'pop', label: '弹入' },
  { value: 'shake', label: '抖动' },
  { value: 'spin', label: '旋转' },
  { value: 'pulse', label: '呼吸' },
  { value: 'bounce', label: '弹跳' },
  { value: 'flip', label: '翻转' },
  { value: 'float', label: '漂浮' },
]

export default function CssAnimTool() {
  const [preset, setPreset] = useState<Preset>('slideUp')
  const [name, setName] = useState('anim-slide-up')
  const [duration, setDuration] = useState('400')
  const [delay, setDelay] = useState('0')
  const [easing, setEasing] = useState('cubic-bezier(0.22, 1, 0.36, 1)')
  const [iteration, setIteration] = useState('1')
  const [direction, setDirection] = useState<'normal' | 'alternate'>('normal')
  const [fill, setFill] = useState<'both' | 'forwards' | 'none'>('both')
  const [replay, setReplay] = useState(0)
  const toast = useToast()

  const safeName = (name.trim() || 'anim').replace(/[^\w-]/g, '-')

  const css = useMemo(
    () => `@keyframes ${safeName} {
${BODIES[preset]}
}

.animate {
  animation: ${safeName} ${Number(duration) || 400}ms ${easing} ${Number(delay) || 0}ms ${Number(iteration) || 1} ${direction} ${fill};
}`,
    [safeName, preset, duration, easing, delay, iteration, direction, fill],
  )

  const reduced = `@media (prefers-reduced-motion: reduce) {
  .animate {
    animation: none;
    opacity: 1;
    transform: none;
  }
}`

  return (
    <ToolLayout title="CSS 关键帧生成" description="常用的入场、抖动、旋转动画，改参数就能用，附系统的「减少动效」兼容写法">
      <Panel title="动画" action={<Button variant="ghost" onClick={() => setReplay((value) => value + 1)}>重播</Button>}>
        <div style={{ padding: 28, background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'center', minHeight: 130, alignItems: 'center' }}>
          <style>{css}</style>
          <div
            key={`${replay}-${safeName}`}
            className="animate"
            style={{
              width: 88,
              height: 88,
              borderRadius: 18,
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 13,
              fontWeight: 600,
              animationIterationCount: iteration === 'infinite' ? 'infinite' : iteration,
            }}
          >
            Aa
          </div>
        </div>
      </Panel>

      <Panel title="参数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="动画类型" inline>
            <Select value={preset} onChange={(value) => setPreset(value as Preset)} options={PRESETS} ariaLabel="动画类型" />
          </Field>
          <Field label="类名" inline hint="同时作为 keyframes 名">
            <Input value={name} onChange={setName} ariaLabel="类名" />
          </Field>
          <Field label="时长（ms）" inline>
            <Input value={duration} onChange={setDuration} type="number" min={50} step={50} ariaLabel="时长" style={{ width: 100 }} />
          </Field>
          <Field label="延迟（ms）" inline>
            <Input value={delay} onChange={setDelay} type="number" min={0} step={50} ariaLabel="延迟" style={{ width: 100 }} />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="缓动" inline>
            <Select
              value={easing}
              onChange={setEasing}
              ariaLabel="缓动"
              options={[
                { value: 'ease', label: 'ease' },
                { value: 'ease-in-out', label: 'ease-in-out' },
                { value: 'linear', label: 'linear' },
                { value: 'ease-out', label: 'ease-out' },
                { value: 'cubic-bezier(0.22, 1, 0.36, 1)', label: 'easeOutQuint（推荐）' },
                { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: '回弹' },
              ]}
            />
          </Field>
          <Field label="次数" inline>
            <Segmented
              value={iteration}
              onChange={(value) => setIteration(String(value))}
              options={[
                { value: '1', label: '1 次' },
                { value: '3', label: '3 次' },
                { value: 'infinite', label: '循环' },
              ]}
            />
          </Field>
          <Field label="方向" inline>
            <Segmented
              value={direction}
              onChange={(value) => setDirection(value as 'normal' | 'alternate')}
              options={[
                { value: 'normal', label: '单向' },
                { value: 'alternate', label: '往复' },
              ]}
            />
          </Field>
          <Field label="结束态" inline>
            <Segmented
              value={fill}
              onChange={(value) => setFill(value as 'both' | 'forwards' | 'none')}
              options={[
                { value: 'both', label: 'both' },
                { value: 'forwards', label: 'forwards' },
                { value: 'none', label: 'none' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="代码"
        action={<Button variant="ghost" onClick={() => copyText(css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={css} rows={14} />
      </Panel>

      <Panel title="无障碍兼容（建议一起加）">
        <ResultBox value={reduced} rows={7} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          前庭功能障碍用户对位移、旋转、缩放敏感，<code className="mono">prefers-reduced-motion</code> 是系统级的「减少动效」开关。
          另外长列表的入场动画别用 <code className="mono">animation-delay</code> 逐个叠加，滚动到可视区再加类更流畅。
        </p>
      </Panel>
    </ToolLayout>
  )
}
