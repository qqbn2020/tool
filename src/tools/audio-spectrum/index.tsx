import { useCallback, useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented } from '../../shared/components/Controls'

export default function AudioSpectrumTool() {
  const [source, setSource] = useState<'file' | 'mic' | 'none'>('none')
  const [fft, setFft] = useState<'1024' | '2048' | '4096'>('2048')
  const [logScale, setLogScale] = useState<'on' | 'off'>('on')
  const [fileName, setFileName] = useState('')
  const [playing, setPlaying] = useState(false)
  const [peakHz, setPeakHz] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const peaksRef = useRef<number[]>([])
  const frameRef = useRef(0)

  const ensure = useCallback(() => {
    let ctx = ctxRef.current
    if (!ctx) {
      ctx = new AudioContext()
      ctxRef.current = ctx
    }
    void ctx.resume()
    if (!analyserRef.current) {
      const analyser = ctx.createAnalyser()
      analyser.fftSize = Number(fft)
      analyser.smoothingTimeConstant = 0.75
      analyserRef.current = analyser
    }
    return ctx
  }, [fft])

  useEffect(() => {
    if (analyserRef.current) analyserRef.current.fftSize = Number(fft)
  }, [fft])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const analyser = analyserRef.current
    const ctx = ctxRef.current
    if (!canvas || !analyser || !ctx) return
    const g = canvas.getContext('2d')
    if (!g) return
    const width = canvas.width
    const height = canvas.height
    const bins = new Uint8Array(analyser.frequencyBinCount)
    analyser.getByteFrequencyData(bins)
    const wave = new Uint8Array(analyser.fftSize)
    analyser.getByteTimeDomainData(wave)

    g.clearRect(0, 0, width, height)
    g.fillStyle = '#0b1220'
    g.fillRect(0, 0, width, height)

    const nyquist = ctx.sampleRate / 2
    const bars = 96
    const maxHz = 16000
    const peak = peaksRef.current
    const accent = '#38bdf8'
    for (let i = 0; i < bars; i += 1) {
      const from = logScale === 'on' ? 30 * Math.pow(maxHz / 30, i / bars) : (i / bars) * nyquist
      const to = logScale === 'on' ? 30 * Math.pow(maxHz / 30, (i + 1) / bars) : ((i + 1) / bars) * nyquist
      const a = Math.max(0, Math.floor((from / nyquist) * bins.length))
      const b = Math.min(bins.length - 1, Math.max(a, Math.ceil((to / nyquist) * bins.length) - 1))
      let sum = 0
      for (let k = a; k <= b; k += 1) sum += bins[k]
      const value = b <= a ? bins[a] : sum / (b - a + 1)
      const h = Math.max(1, (value / 255) * (height - 40))
      const x = (i / bars) * width
      const w = width / bars - 2
      g.fillStyle = accent
      g.fillRect(x, height - 24 - h, w, h)
      peak[i] = Math.max(peak[i] || 0, h)
      peak[i] = Math.max(0, peak[i] - 0.6)
      g.fillStyle = '#f472b6'
      g.fillRect(x, height - 24 - peak[i], w, 2)
    }

    g.strokeStyle = '#22d3ee'
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = 0; i < wave.length; i += 2) {
      const x = (i / wave.length) * width
      const y = height - 12 - ((wave[i] - 128) / 128) * 10
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()

    frameRef.current += 1
    if (frameRef.current % 20 === 0) {
      let maxIndex = 0
      for (let i = 1; i < bins.length; i += 1) if (bins[i] > bins[maxIndex]) maxIndex = i
      setPeakHz(Math.round((maxIndex / bins.length) * nyquist))
    }
    rafRef.current = window.requestAnimationFrame(draw)
  }, [logScale])

  useEffect(() => {
    rafRef.current = window.requestAnimationFrame(draw)
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [draw])

  const stopAll = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setPlaying(false)
    setSource('none')
    setFileName('')
  }

  const onFile = (file: File | null) => {
    if (!file) return
    stopAll()
    const ctx = ensure()
    const audio = new Audio(URL.createObjectURL(file))
    const src = ctx.createMediaElementSource(audio)
    src.connect(analyserRef.current as AnalyserNode)
    ;(analyserRef.current as AnalyserNode).connect(ctx.destination)
    audio.onended = () => setPlaying(false)
    audioRef.current = audio
    void audio.play()
    setPlaying(true)
    setSource('file')
    setFileName(file.name)
  }

  const startMic = async () => {
    stopAll()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = ensure()
      const mic = ctx.createMediaStreamSource(stream)
      mic.connect(analyserRef.current as AnalyserNode)
      setSource('mic')
      setFileName('麦克风输入')
    } catch {
      setFileName('无法访问麦克风')
    }
  }

  const savePng = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '频谱图.png'
    link.click()
  }

  return (
    <ToolLayout description="把音频的频率分布与波形画出来，支持本地音频文件与麦克风输入，可导出频谱截图">
      <Panel title="音频来源">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="file"
            accept="audio/*"
            onChange={(event) => onFile(event.target.files ? event.target.files[0] : null)}
            aria-label="选择音频文件"
          />
          <Button variant="ghost" onClick={startMic}>使用麦克风</Button>
          <Button variant="ghost" onClick={() => { if (audioRef.current) { if (playing) { audioRef.current.pause(); setPlaying(false) } else { void audioRef.current.play(); setPlaying(true) } } }} disabled={source !== 'file'}>
            {playing ? '暂停' : '播放'}
          </Button>
          <Button variant="ghost" onClick={stopAll}>停止</Button>
          <Button variant="ghost" onClick={savePng}>导出频谱图</Button>
        </div>
        <div className="row" style={{ gap: 18, marginTop: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="FFT 点数" inline>
            <Segmented value={fft} onChange={(value) => setFft(value)} options={[{ value: '1024', label: '1024' }, { value: '2048', label: '2048' }, { value: '4096', label: '4096' }]} />
          </Field>
          <Field label="频率轴" inline>
            <Segmented value={logScale} onChange={(value) => setLogScale(value)} options={[{ value: 'on', label: '对数' }, { value: 'off', label: '线性' }]} />
          </Field>
          <span className="chip">{fileName || '未选择音频'}</span>
          <span className="chip">主频约 {peakHz} Hz</span>
        </div>
      </Panel>

      <Panel title="频谱与波形">
        <canvas ref={canvasRef} width={1000} height={320} style={{ width: '100%', height: 'auto', borderRadius: 10 }} />
      </Panel>
    </ToolLayout>
  )
}
