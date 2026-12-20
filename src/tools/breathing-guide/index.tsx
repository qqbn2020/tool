import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'

interface Phase {
  label: string
  seconds: number
  kind: 'in' | 'hold' | 'out' | 'holdOut'
}

const PRESETS: { name: string; phases: Phase[] }[] = [
  {
    name: '4-7-8 放松',
    phases: [
      { label: '吸气', seconds: 4, kind: 'in' },
      { label: '屏息', seconds: 7, kind: 'hold' },
      { label: '呼气', seconds: 8, kind: 'out' },
    ],
  },
  {
    name: '方块呼吸 4-4-4-4',
    phases: [
      { label: '吸气', seconds: 4, kind: 'in' },
      { label: '屏息', seconds: 4, kind: 'hold' },
      { label: '呼气', seconds: 4, kind: 'out' },
      { label: '停住', seconds: 4, kind: 'holdOut' },
    ],
  },
  {
    name: '深呼吸 5-5',
    phases: [
      { label: '吸气', seconds: 5, kind: 'in' },
      { label: '呼气', seconds: 5, kind: 'out' },
    ],
  },
]

export default function BreathingGuideTool() {
  const [preset, setPreset] = useState('4-7-8 放松')
  const [minutes, setMinutes] = useState('3')
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [phaseLeft, setPhaseLeft] = useState(PRESETS[0].phases[0].seconds)
  const timer = useRef<number | null>(null)

  const phases = useMemo(() => PRESETS.find((item) => item.name === preset)?.phases ?? PRESETS[0].phases, [preset])
  const total = Math.max(1, Number(minutes) || 3) * 60
  const phase = phases[phaseIndex % phases.length]

  useEffect(() => {
    if (!running) {
      if (timer.current) window.clearInterval(timer.current)
      timer.current = null
      return
    }
    timer.current = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= total) {
          setRunning(false)
          return total
        }
        return prev + 1
      })
      setPhaseLeft((prev) => {
        if (prev > 1) return prev - 1
        setPhaseIndex((index) => {
          const next = (index + 1) % phases.length
          setPhaseLeft(phases[next].seconds)
          return next
        })
        return phases[(phaseIndex + 1) % phases.length].seconds
      })
    }, 1000)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [phaseIndex, phases, running, total])

  const reset = () => {
    setRunning(false)
    setElapsed(0)
    setPhaseIndex(0)
    setPhaseLeft(phases[0].seconds)
  }

  const scale = phase.kind === 'in' ? 1 : phase.kind === 'out' ? 0.62 : phase.kind === 'hold' ? 1 : 0.62
  const progress = Math.min(100, (elapsed / total) * 100)
  const remain = total - elapsed

  return (
    <ToolLayout title="呼吸训练引导" description="跟着圆形大小呼吸：吸气时放大、呼气时缩小。4-7-8 偏助眠，方块呼吸更适合专注前的稳定心率">
      <Panel title="模式">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented value={preset} onChange={(value) => { setPreset(value); reset() }} options={PRESETS.map((item) => ({ value: item.name, label: item.name }))} />
          <Field label="时长（分钟）" inline>
            <Input value={minutes} onChange={setMinutes} type="number" min={1} max={30} step={1} ariaLabel="时长" style={{ width: 110 }} />
          </Field>
          <Button variant={running ? 'danger' : 'primary'} onClick={() => setRunning((prev) => !prev)}>
            {running ? '暂停' : elapsed > 0 ? '继续' : '开始'}
          </Button>
          <Button variant="ghost" onClick={reset}>重置</Button>
        </div>
      </Panel>

      <Panel title="引导">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '18px 0' }}>
          <div
            style={{
              width: 168,
              height: 168,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 32% 28%, color-mix(in srgb, var(--accent) 70%, #fff), var(--accent))',
              transform: `scale(${running ? scale : 1})`,
              transition: `transform ${Math.max(1, phase.seconds)}s linear`,
              boxShadow: '0 10px 40px color-mix(in srgb, var(--accent) 40%, transparent)',
            }}
          />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 600 }}>{phase.label}</div>
            <div className="mono faint">{phaseLeft} 秒 · 当前第 {Math.floor(elapsed / phases.reduce((acc, item) => acc + item.seconds, 0)) + 1} 轮</div>
          </div>
        </div>
        <div style={{ height: 8, background: 'var(--surface-3)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width 1s linear' }} />
        </div>
        <p className="faint mono" style={{ margin: '10px 0 0', fontSize: 13, textAlign: 'center' }}>
          已进行 {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')} · 剩余 {Math.floor(remain / 60)}:{String(remain % 60).padStart(2, '0')}
        </p>
      </Panel>

      <Panel title="节奏表">
        <table className="data-table">
          <tbody>
            {phases.map((item) => (
              <tr key={item.label}>
                <td style={{ width: 160 }}>{item.label}</td>
                <td className="mono" style={{ width: 120 }}>{item.seconds} 秒</td>
                <td className="faint">{item.kind === 'in' ? '用鼻子缓慢吸气，肩膀别抬' : item.kind === 'out' ? '用嘴或鼻缓慢呼出，比吸气更慢' : '保持不动，别憋到难受'}</td>
              </tr>
            ))}
            <tr>
              <td>单轮</td>
              <td className="mono">{phases.reduce((acc, item) => acc + item.seconds, 0)} 秒</td>
              <td className="faint">约 {Math.floor(total / phases.reduce((acc, item) => acc + item.seconds, 0))} 轮</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          头晕、手脚发麻时立刻停下——那是过度换气，说明屏息时间对你太长，先把秒数调短。
        </p>
      </Panel>
    </ToolLayout>
  )
}
