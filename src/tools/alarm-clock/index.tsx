import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const pad = (n: number) => String(n).padStart(2, '0')

/** 用 Web Audio 生成双音提示，无需外部音频文件 */
function beep(ctx: AudioContext, freq = 880, duration = 0.5) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + duration)
}

export default function AlarmClockTool() {
  const [mode, setMode] = useState<'clock' | 'countdown'>('clock')
  const [time, setTime] = useState(() => {
    const d = new Date(Date.now() + 60_000)
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  })
  const [minutes, setMinutes] = useState('10')
  const [label, setLabel] = useState('休息一下')
  const [hourly, setHourly] = useState(false)
  const [now, setNow] = useState(new Date())
  const [remaining, setRemaining] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const [lastTrigger, setLastTrigger] = useState('')
  const audioRef = useRef<AudioContext | null>(null)
  const deadlineRef = useRef<Date | null>(null)
  const tickRef = useRef<number | null>(null)
  const hourlyMarkRef = useRef<string>('')
  const toast = useToast()

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const fire = (msg: string) => {
    setLastTrigger(`${pad(new Date().getHours())}:${pad(new Date().getMinutes())} ${msg}`)
    const ctx = audioRef.current ?? new AudioContext()
    audioRef.current = ctx
    void ctx.resume()
    beep(ctx, 880, 0.45)
    setTimeout(() => beep(ctx, 1180, 0.6), 700)
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('ToolHub 提醒', { body: msg })
    }
    toast('提醒时间到：' + msg, 'success')
  }

  useEffect(() => {
    if (!running) return
    if (mode === 'clock' && !hourly) {
      const [h, m] = time.split(':').map(Number)
      const nowD = new Date()
      const target = new Date(nowD)
      target.setHours(h, m, 0, 0)
      if (target.getTime() <= nowD.getTime()) target.setDate(target.getDate() + 1)
      deadlineRef.current = target
    } else if (mode === 'countdown') {
      deadlineRef.current = new Date(Date.now() + Math.max(1, Number(minutes) || 1) * 60_000)
    } else {
      deadlineRef.current = null
    }

    const check = () => {
      const d = new Date()
      setNow(d)
      if (deadlineRef.current) {
        const left = Math.floor((deadlineRef.current.getTime() - d.getTime()) / 1000)
        setRemaining(left)
        if (left <= 0) {
          fire(label || '时间到')
          deadlineRef.current = null
          setRunning(false)
          setRemaining(0)
        }
      }
      if (hourly) {
        const mark = `${d.getHours()}`
        if (d.getMinutes() === 0 && hourlyMarkRef.current !== mark) {
          hourlyMarkRef.current = mark
          fire(`${d.getHours()} 点整`)
        }
      }
    }
    check()
    tickRef.current = window.setInterval(check, 1000)
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current)
    }
  }, [running, mode, time, minutes, hourly, label])

  const requestNotify = async () => {
    if (!('Notification' in window)) { toast('当前浏览器不支持桌面通知，仍会响铃', 'error'); return }
    const p = await Notification.requestPermission()
    toast(p === 'granted' ? '已开启桌面通知' : '未获得通知权限，仅页面内提醒', p === 'granted' ? 'success' : 'error')
  }

  const fmtRemain = (s: number | null) => {
    if (s === null || s < 0) return '—'
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return `${h > 0 ? `${h} 小时 ` : ''}${m} 分 ${pad(s % 60)} 秒`
  }

  return (
    <ToolLayout description="网页闹钟：定时响铃并弹出系统通知。需要保持本页在后台标签页不关闭，浏览器才能继续计时">
      <Panel title="当前时间" action={<span className="chip">{pad(now.getHours())}:{pad(now.getMinutes())}:{pad(now.getSeconds())}</span>}>
        <p className="faint" style={{ margin: 0 }}>
          {now.getFullYear()} 年 {now.getMonth() + 1} 月 {now.getDate()} 日 · {['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()]}
        </p>
      </Panel>

      <Panel title="闹钟设置">
        <div className="grid2">
          <Field label="模式">
            <Select
              value={mode}
              onChange={(v) => { setMode(v as 'clock' | 'countdown'); setRunning(false); setRemaining(null) }}
              options={[{ value: 'clock', label: '定点时间' }, { value: 'countdown', label: '倒计时' }]}
              ariaLabel="模式"
            />
          </Field>
          {mode === 'clock' ? (
            <Field label="响铃时间（今天或明天最近的该时刻）">
              <Input type="time" value={time} onChange={setTime} />
            </Field>
          ) : (
            <Field label="倒计时分钟">
              <Input type="number" value={minutes} onChange={setMinutes} min={1} max={600} />
            </Field>
          )}
          <Field label="提醒文字">
            <Input value={label} onChange={setLabel} placeholder="例如：喝水、开会、休息" />
          </Field>
          <Field label="整点报时">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={hourly} onChange={(e) => setHourly(e.target.checked)} />
              <span className="faint">{hourly ? '每小时整点响一次' : '关闭'}</span>
            </label>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => setRunning((r) => !r)}>{running ? '停止' : '开始'}</Button>
          <Button variant="ghost" onClick={() => void requestNotify()}>开启桌面通知</Button>
          {mode === 'countdown' && running && <span className="chip">剩余 {fmtRemain(remaining)}</span>}
          {lastTrigger && <span className="faint" style={{ fontSize: 12 }}>上次提醒：{lastTrigger}</span>}
        </div>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          提示音由浏览器生成，不需要音频文件；第一次响铃前建议先点一次「开始」，让浏览器解锁音频播放权限。
          标签页被彻底关闭后计时会停止。
        </p>
      </Panel>
    </ToolLayout>
  )
}
