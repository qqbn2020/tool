import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

type NoiseType = 'white' | 'pink' | 'brown'

const buildBuffer = (ctx: AudioContext, type: NoiseType) => {
  const length = Math.floor(ctx.sampleRate * 6)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  let brown = 0
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1
    if (type === 'white') {
      data[i] = white * 0.32
      continue
    }
    if (type === 'pink') {
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.1
      b6 = white * 0.115926
      continue
    }
    brown = (brown + 0.02 * white) / 1.02
    data[i] = brown * 3.2
  }
  return buffer
}

export default function NoiseMixTool() {
  const [type, setType] = useState<NoiseType>('pink')
  const [volume, setVolume] = useState(45)
  const [limit, setLimit] = useState<'0' | '15' | '30' | '60' | '120'>('0')
  const [running, setRunning] = useState(false)
  const [left, setLeft] = useState(0)

  const ctxRef = useRef<AudioContext | null>(null)
  const gainRef = useRef<GainNode | null>(null)
  const srcRef = useRef<AudioBufferSourceNode | null>(null)
  const typeRef = useRef(type)
  const volumeRef = useRef(volume)
  typeRef.current = type
  volumeRef.current = volume

  const stop = () => {
    const ctx = ctxRef.current
    const gain = gainRef.current
    const src = srcRef.current
    if (!ctx || !gain || !src) {
      setRunning(false)
      return
    }
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.5)
    try {
      src.stop(now + 0.55)
    } catch {
      /* 已停止 */
    }
    srcRef.current = null
    setRunning(false)
    setLeft(0)
  }

  const start = () => {
    let ctx = ctxRef.current
    if (!ctx) {
      ctx = new AudioContext()
      ctxRef.current = ctx
    }
    void ctx.resume()
    const src = ctx.createBufferSource()
    src.buffer = buildBuffer(ctx, typeRef.current)
    src.loop = true
    const gain = ctx.createGain()
    gain.gain.value = 0.0001
    gain.gain.linearRampToValueAtTime(volumeRef.current / 100, ctx.currentTime + 0.6)
    src.connect(gain)
    gain.connect(ctx.destination)
    src.start()
    srcRef.current = src
    gainRef.current = gain
    setRunning(true)
    setLeft(Number(limit) * 60)
  }

  useEffect(() => () => {
    if (ctxRef.current) void ctxRef.current.close()
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setLeft((value) => (value > 0 ? value - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (running && Number(limit) > 0 && left === 0) stop()
  }, [left, limit, running])

  const mmss = (total: number) => {
    const m = Math.floor(total / 60)
    const s = total % 60
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s
  }

  return (
    <ToolLayout description="用 Web Audio 现场合成白噪、粉噪、棕噪，睡眠定时自动淡出，不需要任何音频文件">
      <Panel title="噪声类型">
        <Segmented value={type} onChange={(value) => { setType(value); if (running) { stop(); window.setTimeout(start, 600) } }} options={[{ value: 'white', label: '白噪' }, { value: 'pink', label: '粉噪' }, { value: 'brown', label: '棕噪' }]} />
        <table className="data-table" style={{ marginTop: 14 }}>
          <tbody>
            <tr>
              <td style={{ width: 90 }}>白噪</td>
              <td>各频率能量相同，像电视雪花声，遮盖环境噪声最直接</td>
            </tr>
            <tr>
              <td>粉噪</td>
              <td>能量随频率升高而衰减，听感接近雨声与瀑布，久听最不刺耳</td>
            </tr>
            <tr>
              <td>棕噪</td>
              <td>低频更重，像远处闷雷与海浪，适合助眠与专注</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="播放">
        <div className="row" style={{ gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="mono" style={{ fontSize: 38, fontWeight: 600, minWidth: 120 }}>{running ? (Number(limit) > 0 ? mmss(left) : '播放中') : '未播放'}</div>
          <div className="stack" style={{ gap: 12, flex: 1, minWidth: 260 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>音量 {volume}%</span>
            <Range value={volume} onChange={(value) => { setVolume(value); if (gainRef.current && ctxRef.current) gainRef.current.gain.setTargetAtTime(value / 100, ctxRef.current.currentTime, 0.05) }} min={0} max={100} ariaLabel="音量" />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>定时关闭</span>
            <Segmented value={limit} onChange={(value) => { setLimit(value); if (running && Number(value) > 0) setLeft(Number(value) * 60) }} options={[{ value: '0', label: '不限' }, { value: '15', label: '15 分' }, { value: '30', label: '30 分' }, { value: '60', label: '60 分' }, { value: '120', label: '2 小时' }]} />
          </div>
        </div>
        <div className="row" style={{ gap: 10, marginTop: 16 }}>
          <Button onClick={() => (running ? stop() : start())}>{running ? '停止' : '开始播放'}</Button>
        </div>
      </Panel>
    </ToolLayout>
  )
}
