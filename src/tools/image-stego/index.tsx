import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

type Mode = 'hide' | 'reveal'

const MAGIC = 'THSG'

function capacityOf(w: number, h: number) {
  // 每个像素承载 1 位；留出 8 字节头部
  return Math.floor((w * h) / 8) - 8
}

export default function ImageStegoTool() {
  const [mode, setMode] = useState<Mode>('hide')
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('image')
  const [payload, setPayload] = useState('这是一段隐藏信息，只有拿到原图才能读出来。')
  const [revealed, setRevealed] = useState('')
  const [capacity, setCapacity] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toast = useToast()

  const load = (files: File[]) => {
    const f = files[0]
    if (!f) return
    setError(''); setRevealed('')
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(f.name.replace(/\.(png|webp|bmp)$/i, ''))
      setCapacity(capacityOf(img.naturalWidth, img.naturalHeight))
      const canvas = canvasRef.current
      if (canvas) {
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')?.drawImage(img, 0, 0)
      }
      URL.revokeObjectURL(url)
    }
    img.onerror = () => { setError('图片解析失败，请用 PNG 图片'); URL.revokeObjectURL(url) }
    img.src = url
  }

  const sizeHint = useMemo(() => {
    const bytes = new TextEncoder().encode(payload).length
    return `${bytes} 字节 / 容量约 ${capacity} 字节`
  }, [payload, capacity])

  const hide = async () => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    setBusy(true); setError('')
    try {
      const bytes = new TextEncoder().encode(payload)
      if (bytes.length > capacity) throw new Error(`文字过长：${bytes.length} 字节超过容量 ${capacity} 字节`)

      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Canvas 不可用')
      ctx.drawImage(image, 0, 0)
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imgData.data
      const bits: number[] = []
      // 头部：magic(4) + 长度(4)
      const header = new TextEncoder().encode(MAGIC)
      const all = new Uint8Array(8 + bytes.length)
      all.set(header, 0)
      const len = new DataView(all.buffer)
      len.setUint32(4, bytes.length, false)
      all.set(bytes, 8)
      for (const b of all) {
        for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1)
      }
      let idx = 0
      for (let p = 0; p < data.length && idx < bits.length; p += 4) {
        data[p] = (data[p] & 0xfe) | bits[idx++]
      }
      ctx.putImageData(imgData, 0, 0)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('PNG 编码失败')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileName}-stego.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast('已生成含隐写信息的 PNG', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '隐写失败')
    } finally { setBusy(false) }
  }

  const reveal = () => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    setError(''); setRevealed('')
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Canvas 不可用')
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const readBytes = (count: number, startBit: number) => {
        const out = new Uint8Array(count)
        let bitPos = startBit
        for (let i = 0; i < count; i++) {
          let value = 0
          for (let b = 0; b < 8; b++) {
            const pixel = Math.floor(bitPos / 1)
            value = (value << 1) | (data[(pixel * 4)] & 1)
            bitPos++
          }
          out[i] = value
        }
        return out
      }
      const header = readBytes(8, 0)
      const magic = new TextDecoder().decode(header.slice(0, 4))
      if (magic !== MAGIC) throw new Error('这张图片里没有本工具写入的隐写信息')
      const length = new DataView(header.buffer).getUint32(4, false)
      if (length <= 0 || length > capacity * 2) throw new Error('隐写数据长度异常，图片可能被重新压缩过')
      const body = readBytes(length, 64)
      setRevealed(new TextDecoder().decode(body))
      toast('已提取隐藏信息', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '提取失败')
    }
  }

  return (
    <ToolLayout description="用 LSB（最低有效位）把文字藏进 PNG 的像素里，画质几乎不变。注意：转存为 JPG 或经过压缩后信息会丢失">
      <Panel title="选择图片">
        <FilePicker
          accept="image/png,image/webp,image/bmp,image/*"
          iconName="image"
          label="选择 PNG 图片"
          hint="必须是 PNG / BMP 等无损格式，JPG 会破坏最低位"
          fileName={image ? `${fileName}` : undefined}
          fileMeta={image ? `${image.naturalWidth} × ${image.naturalHeight} · 容量约 ${formatFileSize(capacity)}` : undefined}
          onFiles={load}
        />
      </Panel>

      <Panel title="模式">
        <Segmented value={mode} onChange={(v) => setMode(v)} options={[{ value: 'hide', label: '写入隐藏文字' }, { value: 'reveal', label: '从图片提取' }]} />
      </Panel>

      {mode === 'hide' ? (
        <Panel title="要隐藏的文字">
          <TextBox value={payload} onChange={setPayload} rows={6} mono={false} placeholder="输入要藏进图片的文字…" />
          <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
            <Button onClick={() => void hide()} disabled={!image || busy}>写入并下载 PNG</Button>
            <span className="chip">{sizeHint}</span>
          </div>
          {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        </Panel>
      ) : (
        <Panel title="提取结果">
          <div className="row" style={{ gap: 8 }}>
            <Button onClick={reveal} disabled={!image}>从当前图片提取</Button>
            {revealed && <Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(revealed); toast('已复制', 'success') }}>复制</Button>}
          </div>
          {revealed && <div style={{ marginTop: 12 }}><TextBox value={revealed} onChange={() => {}} rows={6} mono={false} /></div>}
          {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        </Panel>
      )}

      {image && (
        <Panel title="图片预览">
          <div style={{ textAlign: 'center', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 12 }}>
            <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
