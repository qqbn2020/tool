import { useCallback, useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

type Preset = 'raw' | 'robot' | 'phone' | 'deep' | 'alien' | 'echo' | 'distort'

interface Graph {
  ctx: AudioContext
  stream: MediaStream
  hp: BiquadFilterNode
  lp: BiquadFilterNode
  shaper: WaveShaperNode
  ring: GainNode
  carrier: OscillatorNode
  depth: GainNode
  delay: DelayNode
  feedback: GainNode
  wet: GainNode
  master: GainNode
  recDest: MediaStreamAudioDestinationNode
}

const linearCurve = () => {
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i += 1) curve[i] = (i * 2) / curve.length - 1
  return curve
}

const saturateCurve = (k: number) => {
  const curve = new Float32Array(1024)
  const norm = Math.tanh(k)
  for (let i = 0; i < curve.length; i += 1) {
    const x = (i * 2) / curve.length - 1
    curve[i] = Math.tanh(k * x) / norm
  }
  return curve
}

export default function VoiceChangeTool() {
  const [preset, setPreset] = useState<Preset>('robot')
  const [intensity, setIntensity] = useState(60)
  const [volume, setVolume] = useState(80)
  const [running, setRunning] = useState(false)
  const [recording, setRecording] = useState(false)
  const [clip, setClip] = useState('')
  const [error, setError] = useState('')

  const graphRef = useRef<Graph | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const apply = useCallback((graph: Graph, nextPreset: Preset, nextIntensity: number) => {
    const t = nextIntensity / 100
    const now = graph.ctx.currentTime
    const set = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, 0.03)
    set(graph.ring.gain, 1)
    set(graph.depth.gain, 0)
    set(graph.wet.gain, 0)
    set(graph.feedback.gain, 0)
    set(graph.hp.frequency, 20)
    set(graph.lp.frequency, 20000)
    graph.shaper.curve = linearCurve()
    if (nextPreset === 'robot') {
      set(graph.ring.gain, 0.5)
      set(graph.depth.gain, 0.5)
      set(graph.carrier.frequency, 30 + 90 * t)
      set(graph.hp.frequency, 180)
      set(graph.lp.frequency, 6000)
    } else if (nextPreset === 'phone') {
      set(graph.hp.frequency, 300)
      set(graph.lp.frequency, 3400)
      graph.shaper.curve = saturateCurve(2.5)
    } else if (nextPreset === 'deep') {
      set(graph.lp.frequency, 220 + 500 * (1 - t))
      set(graph.hp.frequency, 20)
    } else if (nextPreset === 'alien') {
      set(graph.ring.gain, 0.5)
      set(graph.depth.gain, 0.3 + 0.4 * t)
      set(graph.carrier.frequency, 6 + 16 * t)
      set(graph.lp.frequency, 5000)
    } else if (nextPreset === 'echo') {
      set(graph.wet.gain, 0.15 + 0.5 * t)
      set(graph.feedback.gain, 0.15 + 0.35 * t)
      graph.delay.delayTime.setTargetAtTime(0.18 + 0.22 * t, now, 0.05)
    } else if (nextPreset === 'distort') {
      graph.shaper.curve = saturateCurve(2 + 22 * t)
      graph.shaper.oversample = '2x'
      set(graph.hp.frequency, 120)
      set(graph.lp.frequency, 7000)
    }
  }, [])

  const start = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      const ctx = new AudioContext()
      const src = ctx.createMediaStreamSource(stream)
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 20
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 20000
      const shaper = ctx.createWaveShaper()
      shaper.curve = linearCurve()
      const ring = ctx.createGain()
      ring.gain.value = 1
      const carrier = ctx.createOscillator()
      carrier.type = 'sine'
      carrier.frequency.value = 60
      const depth = ctx.createGain()
      depth.gain.value = 0
      carrier.connect(depth)
      depth.connect(ring.gain)
      carrier.start()
      const delay = ctx.createDelay(1.5)
      delay.delayTime.value = 0.22
      const feedback = ctx.createGain()
      feedback.gain.value = 0
      const wet = ctx.createGain()
      wet.gain.value = 0
      const master = ctx.createGain()
      master.gain.value = volume / 100
      const recDest = ctx.createMediaStreamDestination()

      src.connect(hp)
      hp.connect(lp)
      lp.connect(shaper)
      shaper.connect(ring)
      ring.connect(master)
      ring.connect(delay)
      delay.connect(feedback)
      feedback.connect(delay)
      delay.connect(wet)
      wet.connect(master)
      master.connect(ctx.destination)
      master.connect(recDest)

      const graph: Graph = { ctx, stream, hp, lp, shaper, ring, carrier, depth, delay, feedback, wet, master, recDest }
      graphRef.current = graph
      apply(graph, preset, intensity)
      setRunning(true)
    } catch {
      setError('无法访问麦克风，请检查浏览器权限与设备连接')
    }
  }

  const stop = () => {
    const graph = graphRef.current
    if (graph) {
      graph.stream.getTracks().forEach((track) => track.stop())
      void graph.ctx.close()
      graphRef.current = null
    }
    setRunning(false)
    setRecording(false)
  }

  useEffect(() => () => {
    if (graphRef.current) {
      graphRef.current.stream.getTracks().forEach((track) => track.stop())
      void graphRef.current.ctx.close()
    }
  }, [])

  useEffect(() => {
    const graph = graphRef.current
    if (graph) apply(graph, preset, intensity)
  }, [preset, intensity, apply])

  useEffect(() => {
    if (graphRef.current && graphRef.current.master) {
      graphRef.current.master.gain.setTargetAtTime(volume / 100, graphRef.current.ctx.currentTime, 0.05)
    }
  }, [volume])

  const toggleRecord = () => {
    const graph = graphRef.current
    if (!graph) return
    if (recording && recorderRef.current) {
      recorderRef.current.stop()
      setRecording(false)
      return
    }
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm'
    const recorder = new MediaRecorder(graph.recDest.stream, { mimeType: mime })
    chunksRef.current = []
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mime })
      if (clip) URL.revokeObjectURL(clip)
      setClip(URL.createObjectURL(blob))
    }
    recorder.start()
    recorderRef.current = recorder
    setRecording(true)
  }

  return (
    <ToolLayout description="麦克风实时变声：机器人、电话、低沉、外星人、回声、失真六种预设，可边变声边录下来">
      <Panel title="麦克风">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <Button onClick={() => (running ? stop() : void start())}>{running ? '停止麦克风' : '开启麦克风'}</Button>
          <Button variant="ghost" onClick={toggleRecord} disabled={!running}>{recording ? '停止录制' : '录制变声'}</Button>
          <span className="chip">{running ? '已开启' : '未开启'}{recording ? ' · 录制中' : ''}</span>
        </div>
        {error && <p style={{ color: 'var(--danger)', marginTop: 12, fontSize: 13.5 }}>{error}</p>}
        <p className="faint" style={{ marginTop: 12, marginBottom: 0, lineHeight: 1.8 }}>
          请戴耳机再开启，否则外放声音会被麦克风再次拾取形成啸叫。所有处理都在浏览器本地完成，音频不上传。
        </p>
      </Panel>

      <Panel title="音效">
        <Segmented
          value={preset}
          onChange={(value) => setPreset(value)}
          options={[
            { value: 'raw', label: '原声' },
            { value: 'robot', label: '机器人' },
            { value: 'phone', label: '电话' },
            { value: 'deep', label: '低沉' },
            { value: 'alien', label: '外星人' },
            { value: 'echo', label: '回声' },
            { value: 'distort', label: '失真' },
          ]}
        />
        <div className="row" style={{ gap: 20, marginTop: 16, flexWrap: 'wrap' }}>
          <div className="stack" style={{ gap: 6, minWidth: 200 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>效果强度 {intensity}%</span>
            <Range value={intensity} onChange={setIntensity} min={0} max={100} ariaLabel="效果强度" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 200 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>耳返音量 {volume}%</span>
            <Range value={volume} onChange={setVolume} min={0} max={100} ariaLabel="耳返音量" />
          </div>
        </div>
      </Panel>

      {clip && (
        <Panel title="录制结果">
          <audio src={clip} controls style={{ width: '100%' }} />
          <div className="row" style={{ gap: 10, marginTop: 12 }}>
            <a className="chip" href={clip} download="变声录音.webm" style={{ textDecoration: 'none' }}>下载录音</a>
          </div>
        </Panel>
      )}

      <Panel title="原理">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9 }}>
          机器人音效是环形调制：把声音与一个 30–120Hz 的正弦波相乘，人声基频被搬到载波附近，听起来就有了金属感。
          电话音效是 300–3400Hz 的带通滤波，正好是传统电话线的频带。低沉是低通切掉高频。回声是延迟加反馈。
          失真用双曲正切做软削波。全部由 Web Audio 节点实时计算，不引入任何音频文件或第三方库。
        </p>
      </Panel>
    </ToolLayout>
  )
}
