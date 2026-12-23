import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

interface Clip {
  id: number
  url: string
  size: number
  duration: number
  time: string
}

export default function AudioRecorderTool() {
  const [recording, setRecording] = useState(false)
  const [paused, setPaused] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [clips, setClips] = useState<Clip[]>([])
  const [error, setError] = useState('')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    if (!recording || paused) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [recording, paused])

  const drawMeter = () => {
    const canvas = canvasRef.current
    const analyser = analyserRef.current
    if (!canvas || !analyser) return
    const g = canvas.getContext('2d')
    if (!g) return
    const data = new Uint8Array(analyser.fftSize)
    analyser.getByteTimeDomainData(data)
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.fillStyle = '#0b1220'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.strokeStyle = '#22d3ee'
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = 0; i < data.length; i += 1) {
      const x = (i / data.length) * canvas.width
      const y = canvas.height / 2 + ((data[i] - 128) / 128) * (canvas.height / 2 - 6)
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
    rafRef.current = window.requestAnimationFrame(drawMeter)
  }

  const start = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm'
      const recorder = new MediaRecorder(stream, { mimeType: mime })
      chunksRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime })
        const clip: Clip = {
          id: Date.now(),
          url: URL.createObjectURL(blob),
          size: blob.size,
          duration: seconds,
          time: new Date().toLocaleTimeString('zh-CN'),
        }
        setClips((prev) => [clip, ...prev])
      }
      recorder.start()
      recorderRef.current = recorder
      setRecording(true)
      setPaused(false)
      setSeconds(0)

      const ctx = new AudioContext()
      ctxRef.current = ctx
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      ctx.createMediaStreamSource(stream).connect(analyser)
      analyserRef.current = analyser
      rafRef.current = window.requestAnimationFrame(drawMeter)
    } catch {
      setError('无法访问麦克风，请检查浏览器权限')
    }
  }

  const stop = () => {
    if (recorderRef.current) recorderRef.current.stop()
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    if (ctxRef.current) void ctxRef.current.close()
    ctxRef.current = null
    analyserRef.current = null
    setRecording(false)
    setPaused(false)
  }

  useEffect(() => () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
    if (ctxRef.current) void ctxRef.current.close()
  }, [])

  const togglePause = () => {
    const recorder = recorderRef.current
    if (!recorder) return
    if (recorder.state === 'recording') {
      recorder.pause()
      setPaused(true)
    } else {
      recorder.resume()
      setPaused(false)
    }
  }

  const sizeText = (size: number) => {
    if (size > 1024 * 1024) return (size / 1024 / 1024).toFixed(2) + ' MB'
    return Math.max(1, Math.round(size / 1024)) + ' KB'
  }

  const mmss = () => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s
  }

  return (
    <ToolLayout description="浏览器内录音：实时波形、暂停继续、多段保存与下载，录音只留在本机">
      <Panel title="录音">
        <div className="row" style={{ gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="mono" style={{ fontSize: 42, fontWeight: 600, minWidth: 130 }}>{mmss()}</div>
          <canvas ref={canvasRef} width={420} height={70} style={{ flex: 1, minWidth: 240, maxWidth: 520, borderRadius: 8 }} />
          <div className="row" style={{ gap: 10 }}>
            <Button onClick={() => (recording ? stop() : void start())}>{recording ? '停止' : '开始录音'}</Button>
            <Button variant="ghost" onClick={togglePause} disabled={!recording}>{paused ? '继续' : '暂停'}</Button>
          </div>
        </div>
        {error && <p style={{ color: 'var(--danger)', marginTop: 12, fontSize: 13.5 }}>{error}</p>}
      </Panel>

      <Panel title={'录音列表（' + clips.length + '）'}>
        {clips.length === 0 && <p className="faint" style={{ margin: 0 }}>还没有录音，点「开始录音」试一下。</p>}
        <div className="stack" style={{ gap: 14 }}>
          {clips.map((clip) => (
            <div key={clip.id} className="stack" style={{ gap: 8, padding: 12, border: '1px solid var(--border)', borderRadius: 10 }}>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="chip">{clip.time}</span>
                <span className="chip">{clip.duration} 秒</span>
                <span className="chip">{sizeText(clip.size)}</span>
                <a className="chip" href={clip.url} download={'录音-' + clip.time.replace(/:/g, '-') + '.webm'} style={{ textDecoration: 'none' }}>下载</a>
                <button type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => setClips((prev) => prev.filter((item) => item.id !== clip.id))}>删除</button>
              </div>
              <audio src={clip.url} controls style={{ width: '100%' }} />
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9 }}>
          录音使用浏览器原生 MediaRecorder，输出 WebM(Opus) 格式，Chrome、Edge、Firefox 均可直接播放与下载。
          录音数据只存在当前页面的内存里，刷新页面就会清空，重要录音请先下载。全程不上传服务器。
        </p>
      </Panel>
    </ToolLayout>
  )
}
