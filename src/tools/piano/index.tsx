import { useCallback, useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Range, Segmented } from '../../shared/components/Controls'

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const WHITE = [0, 2, 4, 5, 7, 9, 11]
const START = 60
const OCTAVES = 2
const KEYS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p']

type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth'

export default function PianoTool() {
  const [wave, setWave] = useState<Wave>('triangle')
  const [volume, setVolume] = useState(55)
  const [sustain, setSustain] = useState<'off' | 'on'>('off')
  const [pressed, setPressed] = useState<number[]>([])
  const [last, setLast] = useState('')

  const ctxRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const nodesRef = useRef(new Map<number, { osc: OscillatorNode; gain: GainNode }>())
  const waveRef = useRef<Wave>(wave)
  const volumeRef = useRef(volume)
  waveRef.current = wave
  volumeRef.current = volume

  const ensure = useCallback(() => {
    let ctx = ctxRef.current
    if (!ctx) {
      ctx = new AudioContext()
      const master = ctx.createGain()
      master.gain.value = volumeRef.current / 100
      master.connect(ctx.destination)
      masterRef.current = master
      ctxRef.current = ctx
    }
    void ctx.resume()
    return ctx
  }, [])

  useEffect(() => {
    if (masterRef.current) masterRef.current.gain.value = volume / 100
  }, [volume])

  const play = useCallback((midi: number) => {
    const ctx = ensure()
    if (nodesRef.current.has(midi)) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = waveRef.current
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.28, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.35)
    osc.connect(gain)
    if (masterRef.current) gain.connect(masterRef.current)
    osc.start(now)
    nodesRef.current.set(midi, { osc, gain })
    setPressed((prev) => (prev.includes(midi) ? prev : [...prev, midi]))
    setLast(NAMES[(midi - START) % 12] + (Math.floor((midi - START) / 12) + 4))
  }, [ensure])

  const stop = useCallback((midi: number) => {
    const node = nodesRef.current.get(midi)
    const ctx = ctxRef.current
    if (!node || !ctx) return
    const now = ctx.currentTime
    node.gain.gain.cancelScheduledValues(now)
    node.gain.gain.setValueAtTime(Math.max(node.gain.gain.value, 0.0001), now)
    node.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3)
    node.osc.stop(now + 0.34)
    nodesRef.current.delete(midi)
    setPressed((prev) => prev.filter((item) => item !== midi))
  }, [])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat) return
      if (event.target instanceof HTMLInputElement) return
      const index = KEYS.indexOf(event.key.toLowerCase())
      if (index < 0) return
      event.preventDefault()
      play(START + index)
    }
    const up = (event: KeyboardEvent) => {
      const index = KEYS.indexOf(event.key.toLowerCase())
      if (index < 0) return
      stop(START + index)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [play, stop])

  useEffect(() => () => {
    if (ctxRef.current) void ctxRef.current.close()
  }, [])

  const whites: { midi: number; index: number }[] = []
  const blacks: { midi: number; left: number }[] = []
  let whiteIndex = 0
  for (let midi = START; midi < START + OCTAVES * 12; midi += 1) {
    const semi = (midi - START) % 12
    if (WHITE.includes(semi)) {
      whites.push({ midi, index: whiteIndex })
      whiteIndex += 1
    } else {
      blacks.push({ midi, left: whiteIndex })
    }
  }
  const totalWhite = whites.length
  const unit = 100 / totalWhite

  return (
    <ToolLayout description="两个八度的可弹奏钢琴，鼠标或键盘都能弹，支持波形与延音，声音现场合成">
      <Panel title="琴键">
        <div style={{ position: 'relative', height: 190, userSelect: 'none' }}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', gap: 3 }}>
            {whites.map((item) => {
              const active = pressed.includes(item.midi)
              return (
                <button
                  key={item.midi}
                  type="button"
                  onMouseDown={() => play(item.midi)}
                  onMouseUp={() => stop(item.midi)}
                  onMouseLeave={() => { if (!sustain.includes('on')) stop(item.midi) }}
                  style={{
                    flex: 1,
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: active ? 'var(--accent)' : 'linear-gradient(180deg, #ffffff, #eef1f6)',
                    color: active ? '#fff' : '#5b6472',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    paddingBottom: 8,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  {item.midi % 12 === 0 ? NAMES[item.midi % 12] + (Math.floor((item.midi - START) / 12) + 4) : ''}
                </button>
              )
            })}
          </div>
          {blacks.map((item) => {
            const active = pressed.includes(item.midi)
            return (
              <button
                key={item.midi}
                type="button"
                onMouseDown={() => play(item.midi)}
                onMouseUp={() => stop(item.midi)}
                onMouseLeave={() => stop(item.midi)}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 'calc(' + item.left * unit + '% - ' + unit * 0.3 + '%)',
                  width: unit * 0.6 + '%',
                  height: '62%',
                  borderRadius: 5,
                  border: '1px solid #1f2733',
                  background: active ? 'var(--accent)' : 'linear-gradient(180deg, #2c3442, #151b24)',
                  cursor: 'pointer',
                  zIndex: 2,
                }}
              />
            )
          })}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {KEYS.map((key, index) => (
            <span key={key} className="chip mono" style={{ minWidth: 34, textAlign: 'center' }}>{key.toUpperCase()}·{NAMES[(START + index) % 12]}</span>
          ))}
        </div>
      </Panel>

      <Panel title="音色">
        <div className="row" style={{ gap: 20, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>波形</span>
            <Segmented value={wave} onChange={(value) => setWave(value)} options={[{ value: 'sine', label: '正弦' }, { value: 'triangle', label: '三角' }, { value: 'square', label: '方波' }, { value: 'sawtooth', label: '锯齿' }]} />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>松开延迟</span>
            <Segmented value={sustain} onChange={(value) => setSustain(value)} options={[{ value: 'off', label: '立即收音' }, { value: 'on', label: '保留鼠标移出' }]} />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 180 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>音量 {volume}%</span>
            <Range value={volume} onChange={setVolume} min={0} max={100} ariaLabel="音量" />
          </div>
          <span className="chip">最近音符 {last || '—'}</span>
        </div>
      </Panel>
    </ToolLayout>
  )
}
