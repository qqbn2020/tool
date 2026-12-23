import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

interface Layer {
  name: string
  img: HTMLImageElement
  url: string
}

type BlendMode = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'lighter' | 'difference'

const VIEW_W = 640

export default function ImageOverlayTool() {
  const [base, setBase] = useState<Layer | null>(null)
  const [top, setTop] = useState<Layer | null>(null)
  const [posX, setPosX] = useState(50)
  const [posY, setPosY] = useState(50)
  const [scale, setScale] = useState(35)
  const [rotate, setRotate] = useState(0)
  const [opacity, setOpacity] = useState(100)
  const [blend, setBlend] = useState<BlendMode>('source-over')
  const [shadow, setShadow] = useState('off')
  const [format, setFormat] = useState('image/png')
  const [result, setResult] = useState<{ url: string; bytes: number; w: number; h: number } | null>(null)
  const [busy, setBusy] = useState(false)

  const viewRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const resultUrlRef = useRef('')

  useEffect(() => () => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
  }, [])

  const load = (file: File, target: 'base' | 'top') => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const layer = { name: file.name, img: image, url }
      if (target === 'base') setBase(layer)
      else setTop(layer)
      setResult(null)
    }
    image.src = url
  }

  /** 把合成结果画到 canvas 上（preview 与导出共用） */
  const paint = (canvas: HTMLCanvasElement, width: number) => {
    if (!base) return
    const ratio = base.img.naturalHeight / base.img.naturalWidth
    canvas.width = Math.max(1, Math.round(width))
    canvas.height = Math.max(1, Math.round(width * ratio))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(base.img, 0, 0, canvas.width, canvas.height)
    if (!top) return

    const targetW = (canvas.width * scale) / 100
    const targetH = (targetW * top.img.naturalHeight) / top.img.naturalWidth
    const cx = (canvas.width * posX) / 100
    const cy = (canvas.height * posY) / 100
    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, opacity / 100))
    ctx.globalCompositeOperation = blend
    ctx.translate(cx, cy)
    ctx.rotate((rotate * Math.PI) / 180)
    if (shadow === 'on') {
      ctx.shadowColor = 'rgba(15,23,42,0.45)'
      ctx.shadowBlur = Math.max(6, targetW * 0.04)
      ctx.shadowOffsetY = Math.max(3, targetW * 0.02)
    }
    ctx.drawImage(top.img, -targetW / 2, -targetH / 2, targetW, targetH)
    ctx.restore()
  }

  useEffect(() => {
    const view = viewRef.current
    if (!view || !base) return
    const width = Math.min(VIEW_W, base.img.naturalWidth)
    paint(view, width)
  })

  const moveLayer = (event: ReactPointerEvent) => {
    if (!top || !stageRef.current || !base) return
    const rect = stageRef.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100
    setPosX(Math.max(-20, Math.min(120, Math.round(x))))
    setPosY(Math.max(-20, Math.min(120, Math.round(y))))
    setResult(null)
  }

  const exportImage = async () => {
    if (!base) return
    setBusy(true)
    try {
      const canvas = document.createElement('canvas')
      paint(canvas, base.img.naturalWidth)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : 0.92),
      )
      if (!blob) return
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      const url = URL.createObjectURL(blob)
      resultUrlRef.current = url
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
    link.download = `overlay.${ext}`
    link.click()
  }

  return (
    <ToolLayout title="图片叠图合成" description="底图 + 叠加图，位置缩放旋转随手调，适合做封面角标、产品水印、画中画对比">
      <Panel title="选择底图">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择底图"
          hint="最终画布尺寸与底图一致"
          fileName={base?.name}
          fileMeta={base ? `${base.img.naturalWidth} × ${base.img.naturalHeight}` : undefined}
          onFiles={(files) => load(files[0], 'base')}
        />
      </Panel>

      <Panel title="选择叠加图">
        <FilePicker
          accept="image/*"
          iconName="layers"
          label="选择叠加图（PNG 透明底更好）"
          hint="叠加图会按比例缩放后盖在底图上"
          fileName={top?.name}
          fileMeta={top ? `${top.img.naturalWidth} × ${top.img.naturalHeight}` : undefined}
          onFiles={(files) => load(files[0], 'top')}
        />
      </Panel>

      <Panel title="位置与样式">
        <div className="grid2">
          <Field label={`水平位置 ${posX}%`}>
            <Range value={posX} onChange={(value) => { setPosX(value); setResult(null) }} min={-20} max={120} step={1} ariaLabel="水平位置" />
          </Field>
          <Field label={`垂直位置 ${posY}%`}>
            <Range value={posY} onChange={(value) => { setPosY(value); setResult(null) }} min={-20} max={120} step={1} ariaLabel="垂直位置" />
          </Field>
          <Field label={`缩放 ${scale}%`} hint="相对底图宽度的百分比">
            <Range value={scale} onChange={(value) => { setScale(value); setResult(null) }} min={5} max={100} step={1} ariaLabel="缩放" />
          </Field>
          <Field label={`旋转 ${rotate}°`}>
            <Range value={rotate} onChange={(value) => { setRotate(value); setResult(null) }} min={-180} max={180} step={1} ariaLabel="旋转" />
          </Field>
          <Field label={`不透明度 ${opacity}%`}>
            <Range value={opacity} onChange={(value) => { setOpacity(value); setResult(null) }} min={0} max={100} step={1} ariaLabel="不透明度" />
          </Field>
          <Field label="混合模式">
            <Select
              value={blend}
              onChange={(value) => { setBlend(value as BlendMode); setResult(null) }}
              options={[
                { value: 'source-over', label: '正常叠加' },
                { value: 'multiply', label: '正片叠底（暗部融合）' },
                { value: 'screen', label: '滤色（亮部融合）' },
                { value: 'overlay', label: '叠加' },
                { value: 'lighter', label: '线性减淡（发光）' },
                { value: 'difference', label: '差值（找不同）' },
              ]}
            />
          </Field>
          <Field label="投影">
            <Select
              value={shadow}
              onChange={(value) => { setShadow(value); setResult(null) }}
              options={[
                { value: 'off', label: '不加投影' },
                { value: 'on', label: '加柔和投影' },
              ]}
            />
          </Field>
          <Field label="输出格式">
            <Select
              value={format}
              onChange={(value) => { setFormat(value); setResult(null) }}
              options={[
                { value: 'image/png', label: 'PNG（保留透明）' },
                { value: 'image/jpeg', label: 'JPG' },
                { value: 'image/webp', label: 'WebP' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <Button onClick={exportImage} disabled={!base || busy}>{busy ? '合成中…' : '合成并预览'}</Button>
          <Button variant="ghost" onClick={download} disabled={!result}>下载</Button>
        </div>
      </Panel>

      <Panel
        title="画布预览"
        action={<span className="chip">{top ? '拖动画面可直接摆放叠加图' : '未选叠加图'}</span>}
      >
        {base ? (
          <div
            ref={stageRef}
            style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', lineHeight: 0, cursor: top ? 'move' : 'default', touchAction: 'none' }}
            onPointerDown={(event) => {
              draggingRef.current = true
              moveLayer(event)
            }}
            onPointerMove={(event) => {
              if (draggingRef.current) moveLayer(event)
            }}
            onPointerUp={() => { draggingRef.current = false }}
            onPointerLeave={() => { draggingRef.current = false }}
          >
            <canvas ref={viewRef} style={{ maxWidth: '100%', borderRadius: 10, display: 'block', border: '1px solid var(--border)' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>先选择底图</div>
        )}
      </Panel>

      <Panel
        title="合成结果"
        action={<span className="chip">{result ? `${result.w} × ${result.h} · ${formatFileSize(result.bytes)}` : '未生成'}</span>}
      >
        {result ? (
          <img src={result.url} alt="合成结果" style={{ maxWidth: '100%', maxHeight: 480, borderRadius: 10 }} />
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>点「合成并预览」按底图原尺寸输出</div>
        )}
      </Panel>
    </ToolLayout>
  )
}
