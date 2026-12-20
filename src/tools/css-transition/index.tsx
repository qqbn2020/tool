import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Range, ResultBox, Select } from '../../shared/components/Controls'

const EASINGS: { value: string; label: string; css: string }[] = [
  { value: 'ease', label: 'ease（默认，两头慢）', css: 'ease' },
  { value: 'linear', label: 'linear（匀速）', css: 'linear' },
  { value: 'ease-in', label: 'ease-in（渐快）', css: 'ease-in' },
  { value: 'ease-out', label: 'ease-out（渐慢，进场首选）', css: 'ease-out' },
  { value: 'ease-in-out', label: 'ease-in-out（两端缓）', css: 'ease-in-out' },
  { value: 'spring', label: '回弹 cubic-bezier(0.34,1.56,0.64,1)', css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { value: 'snap', label: '干脆 cubic-bezier(0.4,0,0.2,1)', css: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  { value: 'smooth', label: '顺滑 cubic-bezier(0.22,1,0.36,1)', css: 'cubic-bezier(0.22, 1, 0.36, 1)' },
]

const PROPS: { value: string; label: string; css: string }[] = [
  { value: 'all', label: 'all（全部属性）', css: 'all' },
  { value: 'transform', label: 'transform（位移缩放）', css: 'transform' },
  { value: 'opacity', label: 'opacity（透明度）', css: 'opacity' },
  { value: 'background-color', label: 'background-color', css: 'background-color' },
  { value: 'color', label: 'color（文字色）', css: 'color' },
  { value: 'box-shadow', label: 'box-shadow', css: 'box-shadow' },
  { value: 'border-radius', label: 'border-radius', css: 'border-radius' },
  { value: 'filter', label: 'filter（滤镜）', css: 'filter' },
]

export default function CssTransitionTool() {
  const [prop, setProp] = useState('transform')
  const [duration, setDuration] = useState(220)
  const [delay, setDelay] = useState(0)
  const [easing, setEasing] = useState('ease-out')
  const [scale, setScale] = useState(115)
  const [lift, setLift] = useState(6)

  const easingCss = EASINGS.find((item) => item.value === easing)?.css ?? 'ease'
  const propCss = PROPS.find((item) => item.value === prop)?.css ?? 'all'

  const declaration = useMemo(() => {
    const parts = [`${propCss}`, `${duration}ms`, easingCss]
    if (delay > 0) parts.push(`${delay}ms`)
    return `transition: ${parts.join(' ')};`
  }, [propCss, duration, easingCss, delay])

  const fullSnippet = useMemo(() => {
    const lines = [
      '.card {',
      `  transition: ${propCss} ${duration}ms ${easingCss}${delay > 0 ? ` ${delay}ms` : ''};`,
    ]
    if (propCss === 'transform') {
      lines.push('  will-change: transform;')
    }
    lines.push('}', '', '.card:hover {')
    if (propCss === 'transform' || propCss === 'all') {
      lines.push(`  transform: translateY(-${lift}px) scale(${(scale / 100).toFixed(2)});`)
    } else if (propCss === 'opacity') {
      lines.push('  opacity: 0.7;')
    } else if (propCss === 'background-color') {
      lines.push('  background-color: var(--accent);')
    } else if (propCss === 'color') {
      lines.push('  color: var(--accent);')
    } else if (propCss === 'box-shadow') {
      lines.push('  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);')
    } else if (propCss === 'border-radius') {
      lines.push('  border-radius: 20px;')
    } else if (propCss === 'filter') {
      lines.push('  filter: brightness(1.15);')
    }
    lines.push('}')
    return lines.join('\n')
  }, [propCss, duration, easingCss, delay, lift, scale])

  const isTransform = propCss === 'transform' || propCss === 'all'

  return (
    <ToolLayout
      title="CSS 过渡生成器"
      description="挑属性、拖时长，右侧立刻能看到悬停效果，输出可直接粘贴的 transition 声明"
    >
      <Panel title="过渡设置">
        <div className="grid2">
          <Field label="过渡属性">
            <Select value={prop} onChange={(value) => setProp(value)} options={PROPS.map((item) => ({ value: item.value, label: item.label }))} />
          </Field>
          <Field label="缓动曲线">
            <Select value={easing} onChange={setEasing} options={EASINGS.map((item) => ({ value: item.value, label: item.label }))} />
          </Field>
        </div>
        <div className="grid2">
          <Field label={`时长 ${duration}ms`} hint="交互反馈 150–250ms 最舒服，超过 400ms 会显得迟钝">
            <Range value={duration} onChange={setDuration} min={50} max={1200} step={10} ariaLabel="时长" />
          </Field>
          <Field label={`延迟 ${delay}ms`}>
            <Range value={delay} onChange={setDelay} min={0} max={800} step={10} ariaLabel="延迟" />
          </Field>
        </div>
        {isTransform && (
          <div className="grid2">
            <Field label={`悬停放大 ${scale}%`}>
              <Range value={scale} onChange={setScale} min={100} max={140} step={1} ariaLabel="放大比例" />
            </Field>
            <Field label={`上浮 ${lift}px`}>
              <Range value={lift} onChange={setLift} min={0} max={24} step={1} ariaLabel="上浮距离" />
            </Field>
          </div>
        )}
      </Panel>

      <Panel title="悬停预览" action={<span className="chip">鼠标移上去</span>}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
          <div
            style={{
              width: 240,
              padding: '22px 20px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              background: 'var(--surface-2)',
              color: 'var(--text)',
              transition: `${propCss} ${duration}ms ${easingCss} ${delay}ms`,
              cursor: 'pointer',
            }}
            onMouseEnter={(event) => {
              const node = event.currentTarget
              if (isTransform) node.style.transform = `translateY(-${lift}px) scale(${(scale / 100).toFixed(2)})`
              if (propCss === 'opacity') node.style.opacity = '0.7'
              if (propCss === 'background-color') node.style.background = 'var(--accent)'
              if (propCss === 'color') node.style.color = 'var(--accent)'
              if (propCss === 'box-shadow') node.style.boxShadow = '0 12px 32px rgba(0,0,0,0.28)'
              if (propCss === 'border-radius') node.style.borderRadius = '20px'
              if (propCss === 'filter') node.style.filter = 'brightness(1.15)'
            }}
            onMouseLeave={(event) => {
              const node = event.currentTarget
              node.style.transform = ''
              node.style.opacity = ''
              node.style.background = 'var(--surface-2)'
              node.style.color = 'var(--text)'
              node.style.boxShadow = ''
              node.style.borderRadius = 'var(--radius-md)'
              node.style.filter = ''
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>悬停看效果</div>
            <div className="faint" style={{ fontSize: 12, lineHeight: 1.6 }}>
              当前：{propCss} · {duration}ms · {easingCss}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="transition 声明">
        <ResultBox value={declaration} rows={2} />
      </Panel>

      <Panel title="完整示例">
        <ResultBox value={fullSnippet} rows={12} />
      </Panel>

      <Panel title="缓动曲线对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>CSS 值</th>
              <th>适用</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>linear</td><td className="mono">linear</td><td>进度条、时钟指针</td></tr>
            <tr><td>ease-out</td><td className="mono">ease-out</td><td>元素进场、悬停反馈</td></tr>
            <tr><td>ease-in</td><td className="mono">ease-in</td><td>元素退场</td></tr>
            <tr><td>ease-in-out</td><td className="mono">ease-in-out</td><td>位移往返、抽屉开合</td></tr>
            <tr><td>snap</td><td className="mono">cubic-bezier(0.4,0,0.2,1)</td><td>Material 风格按钮</td></tr>
            <tr><td>smooth</td><td className="mono">cubic-bezier(0.22,1,0.36,1)</td><td>大位移、页面切换</td></tr>
            <tr><td>spring</td><td className="mono">cubic-bezier(0.34,1.56,0.64,1)</td><td>轻量回弹，别用于大面积元素</td></tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="性能提醒">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>只对 `transform` 与 `opacity` 做动画才走合成层；`width`、`height`、`top`、`margin` 会触发重排，容易掉帧。</li>
          <li>`transition: all` 写起来省事，但会把不相关属性也带上，容易出意外过渡，生产代码建议明确列出属性。</li>
          <li>`will-change: transform` 会常驻一个合成层，用完要能撤，别给整页元素都加。</li>
          <li>系统开启「减少动态效果」时，用 `@media (prefers-reduced-motion: reduce)` 把过渡时长降到 0。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
