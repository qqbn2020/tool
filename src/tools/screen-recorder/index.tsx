import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

const pad = (n: number) => String(n).padStart(2, '0')

export default function ScreenRecorderTool() {
  const [withAudio, setWithAudio] = useState('mic')
  const [fps, setFps] = useState('30')
  const [quality, setQuality] = useState('high')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [result, setResult] = useState('')
  const [sizeText, setSizeText] = useState('')
  const [error, setError] = useState('')
  const recRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamsRef = useRef<MediaStream[]>([])
  const timerRef = useRef<number | null>(null)
  const previewRef = useRef<HTMLVideoElement>(null)
  const toast = useToast()

  useEffect(() => () => {
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()))
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (result) URL.revokeObjectURL(result)
  }, [result])

  const start = async () => {
    setError(''); setResult(''); setSizeText(''); setSeconds(0)
    try {
      if (!('MediaRecorder' in window)) throw new Error('当前浏览器不支持 MediaRecorder 录屏')
      const display = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: Number(fps) || 30 },
        audio: withAudio === 'system',
      })
      streamsRef.current = [display]
      let mixed: MediaStream = display
      if (withAudio === 'mic') {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamsRef.current.push(mic)
        mixed = new MediaStream([...display.getVideoTracks(), ...mic.getAudioTracks()])
      }
      if (previewRef.current) {
        previewRef.current.srcObject = display
        void previewRef.current.play()
      }

      const candidates = quality === 'high'
        ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        : ['video/webm;codecs=vp8,opus', 'video/webm']
      const mime = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm'
      const rec = new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: quality === 'high' ? 8_000_000 : 3_000_000 })
      chunksRef.current = []
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' })
        const url = URL.createObjectURL(blob)
        setResult(url)
        setSizeText(`${formatFileSize(blob.size)} · ${mime.split(';')[0]}`)
        const a = document.createElement('a')
        a.href = url
        a.download = `screen-${Date.now()}.webm`
        a.click()
        toast('录制结束，文件已下载', 'success')
      }
      rec.start(1000)
      recRef.current = rec
      setRecording(true)
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000)
      display.getVideoTracks()[0].addEventListener('ended', () => stop())
    } catch (err) {
      setError('无法开始录屏：' + (err instanceof Error ? err.message : String(err)))
      streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()))
      streamsRef.current = []
    }
  }

  const stop = () => {
    recRef.current?.state === 'recording' && recRef.current.stop()
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()))
    streamsRef.current = []
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
    setRecording(false)
  }

  const mmss = `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`

  return (
    <ToolLayout description="录制整个屏幕、应用窗口或浏览器标签页，可选麦克风或系统声音。导出 WebM，可直接上传视频平台">
      <Panel title="录制设置">
        <div className="grid2">
          <Field label="声音来源">
            <Select
              value={withAudio}
              onChange={setWithAudio}
              options={[
                { value: 'mic', label: '麦克风' },
                { value: 'system', label: '系统/标签页声音' },
                { value: 'none', label: '不录声音' },
              ]}
              ariaLabel="声音来源"
            />
          </Field>
          <Field label="帧率">
            <Input type="number" value={fps} onChange={setFps} min={10} max={60} />
          </Field>
          <Field label="画质">
            <Select
              value={quality}
              onChange={setQuality}
              options={[{ value: 'high', label: '高清（约 8 Mbps）' }, { value: 'small', label: '轻量（约 3 Mbps）' }]}
              ariaLabel="画质"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
          {!recording ? <Button onClick={() => void start()}>开始录屏</Button> : <Button variant="danger" onClick={stop}>停止并保存</Button>}
          {recording && <span className="chip">录制中 {mmss}</span>}
          {sizeText && <span className="chip">{sizeText}</span>}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          开始时会弹出系统选择框，请选「整个屏幕」或某个窗口/标签页；录制结束后点浏览器自带的停止或本页按钮都会保存。
        </p>
      </Panel>

      {(recording || result) && (
        <Panel title="实时画面">
          <div style={{ textAlign: 'center', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 12 }}>
            {recording ? (
              <video ref={previewRef} muted playsInline style={{ maxWidth: '100%', borderRadius: 'var(--radius-sm)' }} />
            ) : (
              <video src={result} controls style={{ maxWidth: '100%', borderRadius: 'var(--radius-sm)' }} />
            )}
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
