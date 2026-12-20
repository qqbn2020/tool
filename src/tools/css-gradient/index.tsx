import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './css-gradient.module.css'

type Kind = 'linear' | 'radial' | 'conic'

interface Stop {
  color: string
  position: number
}

const PRESETS: { name: string; kind: Kind; angle: number; stops: Stop[] }[] = [
  {
    name: '靛紫',
    kind: 'linear',
    angle: 135,
    stops: [
      { color: '#4f46e5', position: 0 },
      { color: '#a855f7', position: 100 },
    ],
  },
  {
    name: '日落',
    kind: 'linear',
    angle: 120,
    stops: [
      { color: '#f97316', position: 0 },
      { color: '#ef4444', position: 50 },
      { color: '#ec4899', position: 100 },
    ],
  },
  {
    name: '青蓝',
    kind: 'linear',
    angle: 90,
    stops: [
      { color: '#06b6d4', position: 0 },
      { color: '#3b82f6', position: 100 },
    ],
  },
  {
    name: '光晕',
    kind: 'radial',
    angle: 0,
    stops: [
      { color: '#ffffff', position: 0 },
      { color: '#4f46e5', position: 100 },
    ],
  },
  {
    name: '彩虹锥',
    kind: 'conic',
    angle: 0,
    stops: [
      { color: '#ef4444', position: 0 },
      { color: '#f59e0b', position: 25 },
      { color: '#10b981', position: 50 },
      { color: '#3b82f6', position: 75 },
      { color: '#ef4444', position: 100 },
    ],
  },
]

const POSITIONS = [
  { value: '50% 50%', label: '中心' },
  { value: '0% 0%', label: '左上' },
  { value: '100% 0%', label: '右上' },
  { value: '0% 100%', label: '左下' },
  { value: '100% 100%', label: '右下' },
]

const stopText = (stops: Stop[]): string =>
  [...stops]
    .sort((left, right) => left.position - right.position)
    .map((stop) => `${stop.color} ${stop.position}%`)
    .join(', ')

export default function CssGradientTool() {
  const [kind, setKind] = useState<Kind>('linear')
  const [angle, setAngle] = useState('135')
  const [position, setPosition] = useState('50% 50%')
  const [stops, setStops] = useState<Stop[]>(PRESETS[0].stops)
  const toast = useToast()

  const css = useMemo(() => {
    const body = stopText(stops)
    if (kind === 'linear') return `linear-gradient(${angle || 0}deg, ${body})`
    if (kind === 'radial') return `radial-gradient(circle at ${position}, ${body})`
    return `conic-gradient(from ${angle || 0}deg at ${position}, ${body})`
  }, [kind, angle, position, stops])

  const snippet = `background: ${css};`

  const updateStop = (index: number, patch: Partial<Stop>) => {
    setStops((prev) => prev.map((stop, position_) => (position_ === index ? { ...stop, ...patch } : stop)))
  }

  return (
    <ToolLayout
      title="CSS 渐变生成器"
      description="调色标、角度与形状，实时看到效果，复制出来就是 background 一行代码"
    >
      <Panel title="预览">
        <div className={styles.preview} style={{ background: css }}>
          <span className={styles.previewText}>渐变预览</span>
        </div>
        <div className={styles.presets}>
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              className={styles.presetChip}
              onClick={() => {
                setKind(preset.kind)
                setAngle(String(preset.angle))
                setStops(preset.stops)
                if (preset.kind === 'radial') setPosition('50% 50%')
              }}
            >
              <span
                className={styles.presetDot}
                style={{ background: `linear-gradient(90deg, ${stopText(preset.stops)})` }}
              />
              {preset.name}
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="参数">
        <div className={styles.form}>
          <Field label="渐变类型">
            <Segmented
              value={kind}
              onChange={setKind}
              options={[
                { value: 'linear', label: '线性' },
                { value: 'radial', label: '径向' },
                { value: 'conic', label: '锥形' },
              ]}
            />
          </Field>
          {kind !== 'radial' && (
            <Field label={kind === 'linear' ? '角度（deg）' : '起始角度（deg）'}>
              <Input type="number" value={angle} onChange={setAngle} min={0} max={360} ariaLabel="角度" />
            </Field>
          )}
          {kind !== 'linear' && (
            <Field label="中心位置">
              <Select value={position} onChange={setPosition} options={POSITIONS} ariaLabel="中心位置" />
            </Field>
          )}
        </div>

        <div className={styles.stops}>
          {stops.map((stop, index) => (
            <div key={index} className={styles.stop}>
              <input
                className={styles.color}
                type="color"
                value={stop.color}
                aria-label={`色标 ${index + 1} 颜色`}
                onChange={(event) => updateStop(index, { color: event.target.value })}
              />
              <Input
                value={stop.color}
                onChange={(value) => updateStop(index, { color: value })}
                ariaLabel={`色标 ${index + 1} 色值`}
              />
              <Input
                type="number"
                value={String(stop.position)}
                onChange={(value) => updateStop(index, { position: Math.max(0, Math.min(100, Number(value) || 0)) })}
                min={0}
                max={100}
                ariaLabel={`色标 ${index + 1} 位置`}
              />
              <span className={styles.unit}>%</span>
              <Button
                variant="ghost"
                disabled={stops.length <= 2}
                onClick={() => setStops((prev) => prev.filter((_, current) => current !== index))}
              >
                删除
              </Button>
            </div>
          ))}
        </div>

        <div className={styles.actions}>
          <Button
            variant="ghost"
            disabled={stops.length >= 8}
            onClick={() =>
              setStops((prev) => [
                ...prev,
                { color: prev[prev.length - 1]?.color ?? '#4f46e5', position: 100 },
              ])
            }
          >
            ＋ 添加色标
          </Button>
          <span className="faint" style={{ fontSize: 12 }}>
            色标最多 8 个，位置按 0–100% 自动排序输出
          </span>
        </div>
      </Panel>

      <Panel
        title="CSS 代码"
        action={
          <Button
            onClick={async () => {
              if (await copyText(snippet)) toast('已复制 CSS', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={snippet} rows={3} />
        <p className={styles.note}>
          贴到样式里即可：<code>.card {'{'} background: {css}; {'}'}</code>
        </p>
      </Panel>
    </ToolLayout>
  )
}
