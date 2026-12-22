import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const RESOLUTIONS = [
  { value: '640x480', label: '640 × 480' },
  { value: '1280x720', label: '1280 × 720（够用）' },
  { value: '1920x1080', label: '1920 × 1080（高清）' },
]

export default function CameraSnapTool() {
  const [resolution, setResolution] = useState('1280x720')
  const [mirror, setMirror] = useState(true)
  const [countdown, setCountdown] = useState('0')
  const [active, setActive] = useState(false)
  const [shot, setShot] = useState('')
  const [tick, setTick] = useState<number | null>(null)
  const [error, setError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const toast = useToast()

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setActive(false)
  }

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
  }, [])

  const start = async () => {
    setError('')
    try {
      const [w, h] = resolution.split('x').map(Number)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: w }, height: { ideal: h } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setActive(true)
    } catch (err) {
      setError('无法访问摄像头：' + (err instanceof Error ? err.message : String(err)) + '（请检查浏览器权限或是否被其它程序占用）')
    }
  }

  const capture = async () => {
    const video = videoRef.current
    if (!video || !streamRef.current) return
    const wait = Number(countdown) || 0
    if (wait > 0) {
      for (let i = wait; i > 0; i--) {
        setTick(i)
        await new Promise((r) => setTimeout(r, 1000))
      }
      setTick(null)
    }
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) { setError('画面还没准备好，稍等一秒再拍'); return }
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) { setError('Canvas 不可用'); return }
    if (mirror) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0, w, h)
    canvas.toBlob((blob) => {
      if (!blob) return
      if (shot) URL.revokeObjectURL(shot)
      const url = URL.createObjectURL(blob)
      setShot(url)
      const a = document.createElement('a')
      a.href = url
      a.download = `camera-${Date.now()}.png`
      a.click()
      toast('已拍照并下载', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout description="用浏览器直接调用摄像头拍照，支持倒计时与镜像翻转。画面只在本机处理，不会上传">
      <Panel title="摄像头设置">
        <div className="grid2">
          <Field label="分辨率">
            <Select value={resolution} onChange={setResolution} options={RESOLUTIONS} ariaLabel="分辨率" />
          </Field>
          <Field label="自拍倒计时">
            <Select
              value={countdown}
              onChange={setCountdown}
              options={[{ value: '0', label: '立即拍摄' }, { value: '3', label: '3 秒' }, { value: '5', label: '5 秒' }, { value: '10', label: '10 秒' }]}
              ariaLabel="倒计时"
            />
          </Field>
          <Field label="镜像（自拍视角）">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
              <span className="faint">{mirror ? '左右翻转' : '保持真实方向'}</span>
            </label>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          {!active ? <Button onClick={() => void start()}>开启摄像头</Button> : <Button variant="ghost" onClick={stop}>关闭摄像头</Button>}
          <Button onClick={() => void capture()} disabled={!active || tick !== null}>{tick !== null ? `${tick} 秒后拍摄` : '拍照'}</Button>
          {shot && <Button variant="ghost" onClick={() => { if (shot) { URL.revokeObjectURL(shot); setShot('') } }}>清除预览</Button>}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="画面">
        <div style={{ textAlign: 'center', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 12 }}>
          <video
            ref={videoRef}
            playsInline
            muted
            style={{ maxWidth: '100%', borderRadius: 'var(--radius-sm)', transform: mirror ? 'scaleX(-1)' : undefined, display: active ? 'inline-block' : 'none' }}
          />
          {!active && <p className="faint" style={{ margin: 0 }}>点击「开启摄像头」后浏览器会弹出授权提示，请选择允许</p>}
        </div>
        {shot && (
          <div style={{ marginTop: 12 }}>
            <img src={shot} alt="拍照结果" style={{ maxWidth: '100%', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }} />
          </div>
        )}
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          摄像头需要在 HTTPS 或 localhost 下才能使用；如果页面被嵌在其它网站里，也可能被权限策略拦截。
        </p>
      </Panel>
    </ToolLayout>
  )
}
