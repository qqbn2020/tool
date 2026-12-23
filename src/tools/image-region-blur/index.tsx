import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

interface Region {
  id: number
  x: number
  y: number
  w: number
  h: number
}

const MAX_VIEW_W = 720
const MAX_VIEW_H = 440

export default function ImageRegionBlurTool() {
  const [fileName, setFileName] = useState('')
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [regions, setRegions] = useState<Region[]>([])
  const [mode, setMode] = useState('mosaic')
  const [cell, setCell] = useState(14)
  const [blur, setBlur] = useState(12)
  const [solid, setSolid] = useState('#111827')
  const [format, setFormat] = useState('image/png')
  const [result, setResult] = useState<{ url: string; bytes: number; w: number; h: number } | null>(null)
  const [busy, setBusy] = useState(false)

  const viewRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<{ x: number; y: number } | null>(null)
  const nextId = useRef(1)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  useEffect(() => {
    const view = viewRef.current
    if (!view || !img) return
    const scale = Math.min(MAX_VIEW_W / img.naturalWidth, MAX_VIEW_H / img.naturalHeight, 1)
    view.width = Math.max(1, Math.round(img.naturalWidth * scale))
    view.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = view.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, view.width, view.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, view.width, view.height)
  }, [img])

  const loadFile = (file: File) => {
    setFileName(file.name)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setImg(image)
      setRegions([])
      setResult(null)
    }
    image.src = url
  }

  const pointToImage = (clientX: number, clientY: number) => {
    const stage = stageRef.current
    if (!stage || !img) return { x: 0, y: 0 }
    const rect = stage.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(img.naturalWidth, ((clientX - rect.left) / rect.width) * img.naturalWidth)),
      y: Math.max(0, Math.min(img.naturalHeight, ((clientY - rect.top) / rect.height) * img.naturalHeight)),
    }
  }

  const start = (event: ReactPointerEvent) => {
    if (!img) return
    event.preventDefault()
    draftRef.current = pointToImage(event.clientX, event.clientY)
  }

  useEffect(() => {
    if (!img) return
    const onMove = (event: PointerEvent) => {
      const draft = draftRef.current
      if (!draft) return
      const p = pointToImage(event.clientX, event.clientY)
      const rect = {
        id: nextId.current,
        x: Math.min(draft.x, p.x),
        y: Math.min(draft.y, p.y),
        w: Math.abs(p.x - draft.x),
        h: Math.abs(p.y - draft.y),
      }
      setRegions((prev) => {
        const rest = prev.filter((item) => item.id !== rect.id)
        return [...rest, rect]
      })
    }
    const onUp = () => {
      if (!draftRef.current) return
      draftRef.current = null
      // 太小的框视为误触，直接丢弃
      setRegions((prev) => prev.filter((item) => item.w >= 6 && item.h >= 6))
      nextId.current += 1
      setResult(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [img])

  const apply = async () => {
    if (!img || regions.length === 0) return
    setBusy(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)

      for (const region of regions) {
        const x = Math.round(region.x)
        const y = Math.round(region.y)
        const w = Math.max(1, Math.round(region.w))
        const h = Math.max(1, Math.round(region.h))
        if (mode === 'solid') {
          ctx.fillStyle = solid
          ctx.fillRect(x, y, w, h)
          continue
        }
        if (mode === 'blur') {
          const temp = document.createElement('canvas')
          temp.width = w
          temp.height = h
          const tctx = temp.getContext('2d')
          if (!tctx) continue
          tctx.drawImage(canvas, x, y, w, h, 0, 0, w, h)
          ctx.save()
          ctx.beginPath()
          ctx.rect(x, y, w, h)
          ctx.clip()
          ctx.filter = `blur(${blur}px)`
          ctx.drawImage(temp, x - blur * 2, y - blur * 2, w + blur * 4, h + blur * 4)
          ctx.restore()
          continue
        }
        // 马赛克：缩小再放大
        const smallW = Math.max(1, Math.round(w / cell))
        const smallH = Math.max(1, Math.round(h / cell))
        const temp = document.createElement('canvas')
        temp.width = smallW
        temp.height = smallH
        const tctx = temp.getContext('2d')
        if (!tctx) continue
        tctx.imageSmoothingEnabled = true
        tctx.drawImage(canvas, x, y, w, h, 0, 0, smallW, smallH)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, w, h)
        ctx.clip()
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(temp, 0, 0, smallW, smallH, x, y, w, h)
        ctx.restore()
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : 0.92),
      )
      if (!blob) return
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setResult({ url, bytes: blob.size, w: canvas.width, h: canvas.height })
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!result) return
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'
    const link = document.createElement('a')
    link.href = result.url
    link.download = `masked.${ext}`
    link.click()
  }

  const overlayStyle = (region: Region): CSSProperties =>
    img
      ? {
          left: `${(region.x / img.naturalWidth) * 100}%`,
          top: `${(region.y / img.naturalHeight) * 100}%`,
          width: `${(region.w / img.naturalWidth) * 100}%`,
          height: `${(region.h / img.naturalHeight) * 100}%`,
        }
      : {}

  return (
    <ToolLayout title="局部打码" description="在图上框选要遮挡的位置，可加多个区域，支持马赛克、模糊、纯色覆盖">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择图片"
          hint="支持 JPG / PNG / WebP，也可直接拖入"
          fileName={fileName}
          fileMeta={img ? `${img.naturalWidth} × ${img.naturalHeight}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="打码方式">
        <div className="grid2">
          <Field label="遮挡方式">
            <Select
              value={mode}
              onChange={(value) => { setMode(value); setResult(null) }}
              options={[
                { value: 'mosaic', label: '马赛克（推荐）' },
                { value: 'blur', label: '高斯模糊' },
                { value: 'solid', label: '纯色覆盖' },
              ]}
            />
          </Field>
          {mode === 'mosaic' && (
            <Field label={`马赛克颗粒 ${cell}px`}>
              <Range value={cell} onChange={(value) => { setCell(value); setResult(null) }} min={4} max={40} step={1} ariaLabel="马赛克颗粒" />
            </Field>
          )}
          {mode === 'blur' && (
            <Field label={`模糊半径 ${blur}px`}>
              <Range value={blur} onChange={(value) => { setBlur(value); setResult(null) }} min={2} max={40} step={1} ariaLabel="模糊半径" />
            </Field>
          )}
          {mode === 'solid' && (
            <Field label="覆盖颜色">
              <Input value={solid} onChange={(value) => { setSolid(value); setResult(null) }} placeholder="#111827" />
            </Field>
          )}
          <Field label="输出格式">
            <Select
              value={format}
              onChange={(value) => { setFormat(value); setResult(null) }}
              options={[
                { value: 'image/png', label: 'PNG' },
                { value: 'image/jpeg', label: 'JPG' },
                { value: 'image/webp', label: 'WebP' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel
        title="框选遮挡区域"
        action={<span className="chip">{regions.length} 个区域</span>}
      >
        {img ? (
          <div
            ref={stageRef}
            style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', touchAction: 'none', cursor: 'crosshair', lineHeight: 0 }}
            onPointerDown={start}
          >
            <canvas ref={viewRef} style={{ maxWidth: '100%', borderRadius: 8, display: 'block' }} />
            {regions.map((region, index) => (
              <div
                key={region.id}
                style={{
                  position: 'absolute',
                  ...overlayStyle(region),
                  border: '1.5px dashed #f43f5e',
                  background: 'rgba(244,63,94,0.18)',
                  color: '#f43f5e',
                  fontSize: 11,
                  fontWeight: 600,
                  lineHeight: '16px',
                  pointerEvents: 'none',
                  borderRadius: 3,
                }}
              >
                <span style={{ position: 'absolute', left: 2, top: 0 }}>{index + 1}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>先选图片，然后在图上按住拖拽即可添加一个遮挡区域</div>
        )}
        <div className="row" style={{ marginTop: 10 }}>
          <Button variant="ghost" onClick={() => { setRegions((prev) => prev.slice(0, -1)); setResult(null) }} disabled={regions.length === 0}>
            撤销上一个
          </Button>
          <Button variant="ghost" onClick={() => { setRegions([]); setResult(null) }} disabled={regions.length === 0}>
            清空区域
          </Button>
          <Button onClick={apply} disabled={!img || regions.length === 0 || busy}>
            {busy ? '处理中…' : '应用打码'}
          </Button>
          <Button variant="ghost" onClick={download} disabled={!result}>下载</Button>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={<span className="chip">{result ? `${result.w} × ${result.h} · ${formatFileSize(result.bytes)}` : '未生成'}</span>}
      >
        {result ? (
          <img src={result.url} alt="打码结果" style={{ maxWidth: '100%', maxHeight: 460, borderRadius: 10 }} />
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>框选区域后点「应用打码」查看效果</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>一个区域不够就多拖几次，编号对应下方的撤销顺序。</li>
          <li>马赛克颗粒越大越安全；证件号、手机号这类短文本建议颗粒 14px 以上并覆盖整行。</li>
          <li>打码是破坏性覆盖，输出后原始像素不再保留，适合直接外发。</li>
          <li>全部在本机 canvas 完成，图片不会上传。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
