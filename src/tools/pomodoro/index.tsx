import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'

const fmt = (total: number): string => {
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const beep = () => {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    ;[0, 0.28, 0.56].forEach((offset) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = offset === 0.28 ? 660 : 880
      gain.gain.setValueAtTime(0.0001, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + offset)
      osc.stop(now + offset + 0.24)
    })
    setTimeout(() => ctx.close(), 1400)
  } catch {
    /* 无音频权限时静默 */
  }
}

export default function PomodoroTool() {
  const [workMin, setWorkMin] = useState('25')
  const [breakMin, setBreakMin] = useState('5')
  const [phase, setPhase] = useState<'work' | 'break'>('work')
  const [remaining, setRemaining] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(0)
  const [muted, setMuted] = useState<'off' | 'on'>('off')
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  const workSec = Math.max(1, Number(workMin) || 25) * 60
  const breakSec = Math.max(1, Number(breakMin) || 5) * 60
  const total = phase === 'work' ? workSec : breakSec
  const ratio = total > 0 ? Math.max(0, Math.min(1, 1 - remaining / total)) : 0

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (remaining > 0 || !running) return
    if (muted === 'off') beep()
    if (phaseRef.current === 'work') {
      setDone((value) => value + 1)
      setPhase('break')
      setRemaining(Math.max(1, Number(breakMin) || 5) * 60)
    } else {
      setPhase('work')
      setRemaining(Math.max(1, Number(workMin) || 25) * 60)
    }
  }, [remaining, running, breakMin, workMin, muted])

  const applySettings = (nextWork: string, nextBreak: string) => {
    setWorkMin(nextWork)
    setBreakMin(nextBreak)
    if (!running) setRemaining((phase === 'work' ? Math.max(1, Number(nextWork) || 25) : Math.max(1, Number(nextBreak) || 5)) * 60)
  }

  const reset = () => {
    setRunning(false)
    setPhase('work')
    setRemaining(workSec)
  }

  const size = 220
  const radius = 96
  const circumference = 2 * Math.PI * radius

  return (
    <ToolLayout title="番茄钟计时" description="25 分钟一段专注，结束自动响铃切到休息，全程本地运行不联网">
      <Panel title={phase === 'work' ? '专注中' : '休息一下'}>
        <div className="row" style={{ gap: 28, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
              <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={12} />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={phase === 'work' ? 'var(--danger)' : 'var(--success)'}
                strokeWidth={12}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - ratio)}
                style={{ transition: 'stroke-dashoffset 0.4s linear' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
              }}
            >
              <div className="mono" style={{ fontSize: 40, fontWeight: 600, letterSpacing: 1 }}>{fmt(remaining)}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{phase === 'work' ? '专注' : '休息'} · {Math.floor(total / 60)} 分钟</div>
            </div>
          </div>

          <div className="stack" style={{ gap: 12, minWidth: 240, flex: 1 }}>
            <div className="row" style={{ gap: 10 }}>
              <Button onClick={() => setRunning((value) => !value)}>{running ? '暂停' : remaining === 0 ? '开始' : '继续'}</Button>
              <Button variant="ghost" onClick={reset}>重置</Button>
              <Button variant="ghost" onClick={() => { setPhase(phase === 'work' ? 'break' : 'work'); setRemaining(phase === 'work' ? breakSec : workSec) }}>
                跳到{phase === 'work' ? '休息' : '专注'}
              </Button>
            </div>
            <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <Field label="专注分钟" inline>
                <Input value={workMin} onChange={(value) => applySettings(value, breakMin)} type="number" min={1} max={180} ariaLabel="专注分钟" style={{ width: 90 }} />
              </Field>
              <Field label="休息分钟" inline>
                <Input value={breakMin} onChange={(value) => applySettings(workMin, value)} type="number" min={1} max={60} ariaLabel="休息分钟" style={{ width: 90 }} />
              </Field>
            </div>
            <div className="row" style={{ gap: 12, alignItems: 'center' }}>
              <Segmented
                value={muted}
                onChange={(value) => setMuted(value as 'off' | 'on')}
                options={[
                  { value: 'off', label: '响铃' },
                  { value: 'on', label: '静音' },
                ]}
              />
              <span className="chip">已完成 {done} 个番茄</span>
            </div>
            <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
              每 {Math.floor(workSec / 60)} 分钟专注后休息 {Math.floor(breakSec / 60)} 分钟，
              4 个番茄约 {(workSec * 4 + breakSec * 3) / 60} 分钟。响铃用 Web Audio 合成，不需要任何音频文件。
            </p>
          </div>
        </div>
      </Panel>
    </ToolLayout>
  )
}
