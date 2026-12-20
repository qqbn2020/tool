import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

export default function ImagePixelateTool() {
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [block, setBlock] = useState(16)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const toast = useToast()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = source.naturalWidth
    const height = source.naturalHeight
    canvas.width = width
    canvas.height = height

    const small = document.createElement('canvas')
    const sw = Math.max(1, Math.round(width / block))
    const sh = Math.max(1, Math.round(height / block))
    small.width = sw
    small.height = sh
    const smallCtx = small.getContext('2d')
    if (!smallCtx) return
    smallCtx.imageSmoothingEnabled = true
    smallCtx.drawImage(source, 0, 0, sw, sh)

    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(small, 0, 0, sw, sh, 0, 0, width, height)
  }, [source, block])

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('请选择图片文件', 'error')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setSource(image)
      setFileName(file.name)
      URL.revokeObjectURL(url)
    }
    image.onerror = () => toast('图片读取失败', 'error')
    image.src = url
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    canvas.toBlob(blob => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${(fileName || 'image').replace(/\.[^.]+$/, '')}-pixel.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
      toast('已导出 PNG', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="图片马赛克"
      description="按像素块大小做马赛克：先把图缩到 1/块大小再放大回来，块越小越细腻；适合给截图里的手机号、头像打码。"
    >
      <Panel title="图片">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <label className="chip" style={{ cursor: 'pointer' }}>
            选择图片
            <input
              type="file"
              accept="image/*"
              onChange={event => onFile(event.target.files?.[0])}
              style={{ display: 'none' }}
            />
          </label>
          <span className="faint">{source ? `${fileName} · ${source.naturalWidth}×${source.naturalHeight}` : '尚未选择图片'}</span>
        </div>
      </Panel>

      <Panel title="参数">
        <Field label={`像素块 ${block}px`} hint="常见打码用 12–24，艺术化风格可用 40 以上">
          <Range value={block} onChange={setBlock} min={2} max={80} step={1} ariaLabel="像素块大小" />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={download} disabled={!source}>下载 PNG</Button>
          <Button variant="ghost" onClick={() => setBlock(16)} disabled={!source}>恢复默认</Button>
        </div>
      </Panel>

      <Panel title="预览">
        <div
          style={{
            padding: 16,
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-2)',
            textAlign: 'center',
            minHeight: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto', display: source ? 'block' : 'none' }} />
          {!source && <span className="faint">选择图片后可在这里预览</span>}
        </div>
      </Panel>
    </ToolLayout>
  )
}
