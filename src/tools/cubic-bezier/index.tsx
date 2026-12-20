import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const bezier = (t: number, p1: number, p2: number): number => {
  const u = 1 - t
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t
}

const sample = (x1: number, y1: number, x2: number, y2: number, steps = 80): string => {
  const points: string[] = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const x = bezier(t, x1, x2)
    const y = 1 - bezier(t, y1, y2)
    points.push(`${(x * 100).toFixed(2)},${(y * 100).toFixed(2)}`)
  }
  return points.join(' ')
}

const PRESETS: Array<[string, [number, number, number, number]]> = [
  ['ease', [0.25, 0.1, 0.25, 1]],
  ['ease-in', [0.42, 0, 1, 1]],
  ['ease-out', [0, 0, 0.58, 1]],
  ['ease-in-out', [0.42, 0, 0.58, 1]],
  ['线性', [0, 0, 1, 1]],
  ['回弹', [0.34, 1.56, 0.64, 1]],
  ['急停', [0.16, 1, 0.3, 1]],
  ['重落', [0.7, 0, 0.84, 0]],
]

export default function CubicBezierTool() {
  const [params, setParams] = useState<[number, number, number, number]>([0.34, 1.56, 0.64, 1])
  const [duration, setDuration] = useState('400')
  const [playing, setPlaying] = useState(true)
  const toast = useToast()

  const [x1, y1, x2, y2] = params
  const curve = useMemo(() => sample(x1, y1, x2, y2), [x1, y1, x2, y2])
  const cssValue = `cubic-bezier(${params.map((value) => Number(value.toFixed(2))).join(', ')})`

  const set = (index: number, value: number) => {
    setParams((prev) => {
      const next = [...prev] as [number, number, number, number]
      next[index] = value
      return next
    })
  }

  const css = `.box {
  transition: transform ${duration}ms ${cssValue};
}
.box:hover { transform: translateX(240px); }`

  return (
    <ToolLayout title="缓动曲线编辑器" description="两条控制点决定手感：x 只能在 0–1 之间，y 可以超出 0–1 做回弹">
      <Panel title="预览">
        <div style={{ position: 'relative', height: 300, padding: 16, background: '#f1f5f9', borderRadius: 'var(--radius-md)' }}>
          <svg viewBox="-6 -46 112 196" style={{ width: 300, height: 340, display: 'block', margin: '0 auto', overflow: 'visible' }}>
            <rect x="0" y="0" width="100" height="100" fill="#fff" stroke="#cbd5e1" strokeWidth="0.4" />
            <line x1="0" y1="0" x2="100" y2="100" stroke="#e2e8f0" strokeWidth="0.4" strokeDasharray="2 2" />
            <polyline points={`0,100 ${x1 * 100},${(1 - y1) * 100} ${x2 * 100},${(1 - y2) * 100} 100,0`} fill="none" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2 2" />
            <polyline points={curve} fill="none" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" />
            <circle cx={x1 * 100} cy={(1 - y1) * 100} r="3" fill="#0891b2" />
            <circle cx={x2 * 100} cy={(1 - y2) * 100} r="3" fill="#0891b2" />
            <text x="0" y="116" fontSize="4" fill="#64748b">0</text>
            <text x="96" y="116" fontSize="4" fill="#64748b">1</text>
          </svg>
        </div>
        <div
          key={`${params.join('-')}-${playing}`}
          style={{
            marginTop: 14,
            height: 40,
            borderRadius: 999,
            background: 'var(--surface-2)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 6,
              left: 6,
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #7c3aed, #0891b2)',
              animation: playing ? `slide ${Number(duration) || 400}ms ${cssValue} infinite alternate` : 'none',
            }}
          />
        </div>
        <style>{`@keyframes slide { from { left: 6px } to { left: calc(100% - 34px) } }`}</style>
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          <Button variant="ghost" onClick={() => setPlaying((value) => !value)}>{playing ? '暂停' : '播放'}</Button>
        </div>
      </Panel>

      <Panel title="控制点">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {(['x1', 'y1', 'x2', 'y2'] as const).map((label, index) => (
            <Field key={label} label={label} inline>
              <Input
                value={String(params[index])}
                onChange={(value) => set(index, Number(value) || 0)}
                type="number"
                step={0.01}
                min={index % 2 === 0 ? 0 : -2}
                max={index % 2 === 0 ? 1 : 3}
                ariaLabel={label}
              />
            </Field>
          ))}
          <Field label="时长（ms）" inline>
            <Input value={duration} onChange={setDuration} type="number" min={50} step={50} ariaLabel="时长" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 14, gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map(([name, value]) => (
            <Button key={name} variant="ghost" onClick={() => setParams(value)}>{name}</Button>
          ))}
        </div>
      </Panel>

      <Panel
        title="代码"
        action={<Button variant="ghost" onClick={() => copyText(css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={css} rows={6} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 160 }}>缓动值</td>
              <td className="mono">{cssValue}</td>
            </tr>
            <tr>
              <td>起步 / 收尾速度</td>
              <td className="mono">
                {y1 > 0.5 ? '起步快' : '起步缓'} / {y2 > 0.5 ? '收尾慢（先冲后停）' : '收尾快'}
              </td>
            </tr>
            <tr>
              <td>是否越界</td>
              <td className="mono">{y1 > 1 || y2 > 1 || y1 < 0 || y2 < 0 ? '会回弹 / 过冲' : '不会过冲'}</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
