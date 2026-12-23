import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

type ClickKind = 'accent' | 'beat' | 'sub'

export default function MetronomeTool() {
  const [bpm, setBpm] = useState(96)
  const [perBar, setPerBar] = useState<'2' | '3' | '4' | '6'>('4')
  const [subDivision, setSubDivision] = useState<'1' | '2' | '3'>('1')
  const [volume, setVolume] = useState(70)
  const [accent, setAccent] = useState<'on' | 'off'>('on')
  const [running, setRunning] = useState(false)
  const [beat, setBeat] = useState(-1)
  const [bars, setBars] = useState(0)
  const [taps, setTaps] = useState<number[]>([])

  const ctxRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const nextRef = useRef(0)
  const posRef = useRef(0)
  const timerRef = useRef<number | null>(null)
  const bpmRef = useRef(bpm)
  const beatsRef = useRef(Number(perBar))
  const subRef = useRef(Number(subDivision))
  const accentRef = useRef(accent === 'on')

  bpmRef.current = bpm
  beatsRef.current = Number(perBar)
  subRef.current = Number(subDivision)
  accentRef.current = accent === 'on'

  useEffect(() => {
    if (masterRef.current) masterRef.current.gain.value = volume / 100
  }, [volume])

  useEffect(() => () => {
    if (ctxRef.current) void ctxRef.current.close()
  }, [])

  const click = (ctx: AudioContext, time: number, kind: ClickKind) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = kind === 'accent' ? 1600 : kind === 'beat' ? 1050 : 760
    const peak = kind === 'accent' ? 0.3 : kind === 'beat' ? 0.19 : 0.09
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)
    osc.connect(gain)
    if (masterRef.current) gain.connect(masterRef.current)
    osc.start(time)
    osc.stop(time + 0.08)
  }

  useEffect(() => {
    if (!running) return
    let ctx = ctxRef.current
    if (!ctx) {
      ctx = new AudioContext()
      const master = ctx.createGain()
      master.gain.value = volume / 100
      master.connect(ctx.destination)
      masterRef.current = master
      ctxRef.current = ctx
    }
    void ctx.resume()
    nextRef.current = ctx.currentTime + 0.1
    posRef.current = 0
    const lookahead = () => {
      const c = ctxRef.current
      if (!c || !masterRef.current) return
      while (nextRef.current < c.currentTime + 0.2) {
        const pos = posRef.current
        const subs = subRef.current
        const beats = beatsRef.current
        const delay = Math.max(0, (nextRef.current - c.currentTime) * 1000)
        if (pos % subs === 0) {
          const index = Math.floor(pos / subs) % beats
          const kind: ClickKind = accentRef.current && index === 0 ? 'accent' : 'beat'
          click(c, nextRef.current, kind)
          window.setTimeout(() => setBeat(index), delay)
          if (index === 0 && pos > 0) window.setTimeout(() => setBars((value) => value + 1), delay)
        } else {
          click(c, nextRef.current, 'sub')
        }
        posRef.current = pos + 1
        nextRef.current += 60 / bpmRef.current / subs
      }
    }
    lookahead()
    timerRef.current = window.setInterval(lookahead, 25)
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
      timerRef.current = null
      setBeat(-1)
    }
  }, [running])

  const tap = () => {
    const now = performance.now()
    const list = [...taps, now].slice(-6)
    setTaps(list)
    if (list.length < 3) return
    const diffs: number[] = []
    for (let i = 1; i < list.length; i += 1) diffs.push(list[i] - list[i - 1])
    const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length
    const next = Math.round(60000 / avg)
    if (next >= 30 && next <= 280) setBpm(next)
  }

  const dots = Array.from({ length: Number(perBar) }, (_, index) => index)

  return (
    <ToolLayout description="机械节拍器：Web Audio 精确调度不飘拍，支持重音、细分子拍与手动敲速">
      <Panel title="节拍">
        <div className="row" style={{ gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="stack" style={{ alignItems: 'center', gap: 6, minWidth: 130 }}>
            <div className="mono" style={{ fontSize: 46, fontWeight: 600, lineHeight: 1 }}>{bpm}</div>
            <div className="faint" style={{ fontSize: 12 }}>BPM · {(60 / bpm).toFixed(2)} 秒/拍</div>
          </div>
          <div className="stack" style={{ gap: 14, flex: 1, minWidth: 280 }}>
            <Range value={bpm} onChange={setBpm} min={30} max={250} ariaLabel="速度" />
            <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="row" style={{ gap: 10 }}>
                {dots.map((index) => (
                  <span
                    key={index}
                    style={{
                      width: index === 0 ? 30 : 22,
                      height: index === 0 ? 30 : 22,
                      borderRadius: '50%',
                      display: 'inline-block',
                      background: beat === index ? (index === 0 ? 'var(--accent)' : 'var(--success)') : 'var(--surface-3)',
                      transition: 'background 60ms linear',
                    }}
                  />
                ))}
              </div>
              <span className="chip">第 {bars + 1} 小节</span>
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
          <Button onClick={() => setRunning((value) => !value)}>{running ? '停止' : '开始'}</Button>
          <Button variant="ghost" onClick={tap}>敲击测速</Button>
          <Button variant="ghost" onClick={() => setBars(0)}>重置小节</Button>
        </div>
      </Panel>

      <Panel title="参数">
        <div className="row" style={{ gap: 18, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>每小节拍数</span>
            <Segmented value={perBar} onChange={(value) => setPerBar(value)} options={[{ value: '2', label: '2/4' }, { value: '3', label: '3/4' }, { value: '4', label: '4/4' }, { value: '6', label: '6/8' }]} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>细分子拍</span>
            <Segmented value={subDivision} onChange={(value) => setSubDivision(value)} options={[{ value: '1', label: '四分' }, { value: '2', label: '八分' }, { value: '3', label: '三连' }]} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>首拍重音</span>
            <Segmented value={accent} onChange={(value) => setAccent(value)} options={[{ value: 'on', label: '开' }, { value: 'off', label: '关' }]} />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 180 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>音量 {volume}%</span>
            <Range value={volume} onChange={setVolume} min={0} max={100} ariaLabel="音量" />
          </div>
        </div>
      </Panel>
    </ToolLayout>
  )
}
