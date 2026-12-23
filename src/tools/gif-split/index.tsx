import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button } from '../../shared/components/Controls'

interface Frame {
  url: string
  blob: Blob
  width: number
  height: number
}

interface DecodedImage {
  displayWidth: number
  displayHeight: number
  width: number
  height: number
  close: () => void
}

interface DecoderLike {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null }
  decode: (options: { frameIndex: number }) => Promise<{ image: DecodedImage }>
}

export default function GifSplitTool() {
  const [frames, setFrames] = useState<Frame[]>([])
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    setFrames([])
    setError('')
    setBusy(true)
    try {
      const holder = window as unknown as { ImageDecoder?: new (init: { data: ArrayBuffer; type: string }) => DecoderLike }
      const Decoder = holder.ImageDecoder
      if (!Decoder) {
        setError('当前浏览器不支持 WebCodecs 的 ImageDecoder，请使用 Chrome / Edge 94 以上版本')
        return
      }
      const buffer = await file.arrayBuffer()
      const decoder = new Decoder({ data: buffer, type: file.type || 'image/gif' })
      await decoder.tracks.ready
      const track = decoder.tracks.selectedTrack
      const count = track ? track.frameCount : 1
      const out: Frame[] = []
      for (let i = 0; i < count; i += 1) {
        const result = await decoder.decode({ frameIndex: i })
        const image = result.image
        const canvas = document.createElement('canvas')
        canvas.width = image.displayWidth || image.width
        canvas.height = image.displayHeight || image.height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(image as unknown as CanvasImageSource, 0, 0)
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((value) => resolve(value), 'image/png'))
          if (blob) out.push({ url: URL.createObjectURL(blob), blob, width: canvas.width, height: canvas.height })
        }
        image.close()
      }
      setFrames(out)
      if (out.length === 0) setError('没有解析到任何帧，可能不是有效的动图文件')
    } catch {
      setError('解析失败：文件可能已损坏，或不是 GIF / APNG / WebP 动图')
    } finally {
      setBusy(false)
    }
  }

  const saveOne = (frame: Frame, index: number) => {
    const link = document.createElement('a')
    link.href = frame.url
    link.download = 'frame-' + String(index + 1).padStart(3, '0') + '.png'
    link.click()
  }

  const saveZip = async () => {
    if (frames.length === 0) return
    const { zipSync } = await import('fflate')
    const entries: Record<string, Uint8Array> = {}
    for (let i = 0; i < frames.length; i += 1) {
      const buffer = await frames[i].blob.arrayBuffer()
      entries['frame-' + String(i + 1).padStart(3, '0') + '.png'] = new Uint8Array(buffer)
    }
    const zipped = zipSync(entries)
    const blob = new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = (fileName.replace(/\.[^.]+$/, '') || '动图') + '-拆帧.zip'
    link.click()
  }

  return (
    <ToolLayout description="把 GIF 动图逐帧拆成 PNG 图片，可单张下载或打包成 ZIP，全部在本地解析">
      <Panel title="选择动图">
        <FilePicker
          onFiles={(files) => void load(files)}
          accept="image/gif,image/webp,image/apng"
          label="点击选择动图"
          hint="支持 GIF / APNG / 动态 WebP，拆帧在本地完成"
          fileName={fileName}
          fileMeta={frames.length > 0 ? frames.length + ' 帧 · ' + frames[0].width + '×' + frames[0].height : ''}
          busy={busy}
        />
        <div className="row" style={{ gap: 10, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button onClick={() => void saveZip()} disabled={frames.length === 0}>打包下载 ZIP</Button>
          <span className="chip">{frames.length} 帧</span>
        </div>
        {error && <p style={{ color: 'var(--danger)', marginTop: 12, fontSize: 13.5 }}>{error}</p>}
      </Panel>

      {frames.length > 0 && (
        <Panel title="帧预览">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
            {frames.map((frame, index) => (
              <div key={frame.url} className="stack" style={{ gap: 6, alignItems: 'center', border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                <img src={frame.url} alt={'第 ' + (index + 1) + ' 帧'} style={{ width: '100%', height: 'auto', borderRadius: 4, background: 'repeating-conic-gradient(#eef2f7 0% 25%, #ffffff 0% 50%) 50% / 12px 12px' }} />
                <span className="faint" style={{ fontSize: 11.5 }}>第 {index + 1} 帧</span>
                <button type="button" className="chip" style={{ cursor: 'pointer', fontSize: 11.5 }} onClick={() => saveOne(frame, index)}>下载</button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9, fontSize: 12.5 }}>
          拆帧使用浏览器原生的 WebCodecs ImageDecoder，逐帧解码后画到 Canvas 再导出 PNG，所以不需要上传服务器。
          拆出来的帧可以直接做表情包素材、逐帧检查动画，或者导入剪辑软件重新合成。
        </p>
      </Panel>
    </ToolLayout>
  )
}
