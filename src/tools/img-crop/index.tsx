import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

type DragMode = 'new' | 'move' | 'nw' | 'ne' | 'sw' | 'se'

const RATIOS: { value: string; label: string; ratio: number | null }[] = [
  { value: 'free', label: '自由比例', ratio: null },
  { value: '1:1', label: '1 : 1 正方形', ratio: 1 },
  { value: '4:3', label: '4 : 3', ratio: 4 / 3 },
  { value: '3:4', label: '3 : 4 竖版', ratio: 3 / 4 },
  { value: '16:9', label: '16 : 9 横版', ratio: 16 / 9 },
  { value: '9:16', label: '9 : 16 竖屏', ratio: 9 / 16 },
  { value: '3:2', label: '3 : 2 照片', ratio: 3 / 2 },
  { value: '2:1', label: '2 : 1 封面', ratio: 2 },
]

const MAX_VIEW_W = 720
const MAX_VIEW_H = 440

const clampRect = (rect: Rect, w: number, h: number): Rect => {
  const cw = Math.max(8, Math.min(rect.w, w))
  const ch = Math.max(8, Math.min(rect.h, h))
  return {
    x: Math.max(0, Math.min(rect.x, w - cw)),
    y: Math.max(0, Math.min(rect.y, h - ch)),
    w: cw,
    h: ch,
  }
}

const HANDLES: [DragMode, CSSProperties][] = [
  ['nw', { left: -6, top: -6, cursor: 'nwse-resize' }],
  ['ne', { right: -6, top: -6, cursor: 'nesw-resize' }],
  ['sw', { left: -6, bottom: -6, cursor: 'nesw-resize' }],
  ['se', { right: -6, bottom: -6, cursor: 'nwse-resize' }],
]

export default function ImageCropTool() {
  const [fileName, setFileName] = useState('')
  const [orig, setOrig] = useState<HTMLImageElement | null>(null)
  const [src, setSrc] = useState<HTMLCanvasElement | null>(null)
  const [rot, setRot] = useState(0)
  const [straighten, setStraighten] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [ratio, setRatio] = useState('free')
  const [crop, setCrop] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 })
  const [outW, setOutW] = useState('')
  const [format, setFormat] = useState('image/png')
  const [quality, setQuality] = useState(92)
  const [result, setResult] = useState<{ url: string; bytes: number; w: number; h: number } | null>(null)
  const [busy, setBusy] = useState(false)

  const viewRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ mode: DragMode; startX: number; startY: number; base: Rect } | null>(null)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  /* ---------- 预处理：旋转 / 倾斜校正 / 翻转 ---------- */
  const buildSrc = useCallback((img: HTMLImageElement, deg: number, fine: number, fh: boolean, fv: boolean) => {
    const w = img.naturalWidth
    const h = img.naturalHeight
    const t = ((deg + fine) * Math.PI) / 180
    const cos = Math.abs(Math.cos(t))
    const sin = Math.abs(Math.sin(t))
    const bw = Math.max(1, Math.round(w * cos + h * sin))
    const bh = Math.max(1, Math.round(w * sin + h * cos))
    const canvas = document.createElement('canvas')
    canvas.width = bw
    canvas.height = bh
    const ctx = canvas.getContext('2d')
    if (!ctx) return canvas
    ctx.translate(bw / 2, bh / 2)
    ctx.rotate(t)
    ctx.scale(fh ? -1 : 1, fv ? -1 : 1)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, -w / 2, -h / 2)
    return canvas
  }, [])

  const defaultCrop = useCallback((canvas: HTMLCanvasElement, ratioValue: string): Rect => {
    const preset = RATIOS.find((item) => item.value === ratioValue)
    let w = canvas.width
    let h = canvas.height
    if (preset?.ratio) {
      if (w / h > preset.ratio) w = h * preset.ratio
      else h = w / preset.ratio
    }
    return { x: (canvas.width - w) / 2, y: (canvas.height - h) / 2, w, h }
  }, [])

  const loadFile = (file: File) => {
    setFileName(file.name)
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setOrig(img)
      const canvas = buildSrc(img, rot, straighten, flipH, flipV)
      setSrc(canvas)
      setCrop(defaultCrop(canvas, ratio))
      setResult(null)
    }
    img.src = url
  }

  const rework = (patch: Partial<{ rot: number; straighten: number; flipH: boolean; flipV: boolean; ratio: string }>) => {
    if (!orig) return
    const next = { rot, straighten, flipH, flipV, ratio, ...patch }
    setRot(next.rot)
    setStraighten(next.straighten)
    setFlipH(next.flipH)
    setFlipV(next.flipV)
    setRatio(next.ratio)
    const canvas = buildSrc(orig, next.rot, next.straighten, next.flipH, next.flipV)
    setSrc(canvas)
    setCrop(defaultCrop(canvas, next.ratio))
    setResult(null)
  }

  /* ---------- 展示画布 ---------- */
  useEffect(() => {
    const view = viewRef.current
    if (!view || !src) return
    const scale = Math.min(MAX_VIEW_W / src.width, MAX_VIEW_H / src.height, 1)
    view.width = Math.max(1, Math.round(src.width * scale))
    view.height = Math.max(1, Math.round(src.height * scale))
    const ctx = view.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, view.width, view.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(src, 0, 0, view.width, view.height)
  }, [src])

  /* ---------- 拖拽 ---------- */
  const pointToSrc = (clientX: number, clientY: number) => {
    const stage = stageRef.current
    if (!stage || !src) return { x: 0, y: 0 }
    const rect = stage.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(src.width, ((clientX - rect.left) / rect.width) * src.width)),
      y: Math.max(0, Math.min(src.height, ((clientY - rect.top) / rect.height) * src.height)),
    }
  }

  const beginDrag = (event: ReactPointerEvent, mode: DragMode) => {
    if (!src) return
    event.preventDefault()
    event.stopPropagation()
    const p = pointToSrc(event.clientX, event.clientY)
    dragRef.current = { mode, startX: p.x, startY: p.y, base: { ...crop } }
  }

  useEffect(() => {
    if (!src) return
    const presetRatio = RATIOS.find((item) => item.value === ratio)?.ratio ?? null

    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const p = pointToSrc(event.clientX, event.clientY)
      const dx = p.x - drag.startX
      const dy = p.y - drag.startY
      const base = drag.base
      let next: Rect

      if (drag.mode === 'move') {
        next = { ...base, x: base.x + dx, y: base.y + dy }
      } else if (drag.mode === 'new') {
        const x = Math.min(drag.startX, p.x)
        const y = Math.min(drag.startY, p.y)
        let w = Math.abs(dx)
        let h = Math.abs(dy)
        if (presetRatio) {
          if (w >= h * presetRatio) h = w / presetRatio
          else w = h * presetRatio
        }
        next = { x, y, w, h }
      } else {
        let { x, y, w, h } = base
        if (drag.mode.includes('w')) {
          x = base.x + dx
          w = base.w - dx
        }
        if (drag.mode.includes('e')) w = base.w + dx
        if (drag.mode.includes('n')) {
          y = base.y + dy
          h = base.h - dy
        }
        if (drag.mode.includes('s')) h = base.h + dy
        if (presetRatio) {
          if (drag.mode.includes('e') || drag.mode.includes('w')) h = w / presetRatio
          else w = h * presetRatio
          if (drag.mode.includes('w')) x = base.x + base.w - w
          if (drag.mode.includes('n')) y = base.y + base.h - h
        }
        next = { x, y, w: Math.max(8, w), h: Math.max(8, h) }
      }
      setCrop(clampRect(next, src.width, src.height))
    }
    const onUp = () => {
      dragRef.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [src, ratio, crop])

  /* ---------- 导出 ---------- */
  const exportImage = async () => {
    if (!src || crop.w < 1 || crop.h < 1) return
    setBusy(true)
    try {
      const target = Number(outW) || Math.round(crop.w)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(target))
      canvas.height = Math.max(1, Math.round((target * crop.h) / crop.w))
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(src, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100),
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
    link.download = `crop-${result.w}x${result.h}.${ext}`
    link.click()
  }

  const boxStyle: CSSProperties | undefined = src
    ? {
        left: `${(crop.x / src.width) * 100}%`,
        top: `${(crop.y / src.height) * 100}%`,
        width: `${(crop.w / src.width) * 100}%`,
        height: `${(crop.h / src.height) * 100}%`,
      }
    : undefined

  return (
    <ToolLayout title="图片自由裁剪" description="在图上拖拽框选要保留的区域，支持固定比例、旋转校正与翻转，导出前可指定宽度">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择图片"
          hint="支持 JPG / PNG / WebP / GIF，也可直接拖入"
          fileName={fileName}
          fileMeta={orig ? `${orig.naturalWidth} × ${orig.naturalHeight}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="校正与比例">
        <div className="grid2">
          <Field label="旋转">
            <Select
              value={String(rot)}
              onChange={(value) => rework({ rot: Number(value) })}
              options={[
                { value: '0', label: '不旋转' },
                { value: '90', label: '顺时针 90°' },
                { value: '180', label: '180°' },
                { value: '270', label: '逆时针 90°' },
              ]}
            />
          </Field>
          <Field label="裁剪比例">
            <Select
              value={ratio}
              onChange={(value) => rework({ ratio: value })}
              options={RATIOS.map((item) => ({ value: item.value, label: item.label }))}
            />
          </Field>
        </div>
        <Field label={`倾斜校正 ${straighten}°`} hint="照片拍歪时用微弱旋转摆正，校正后裁剪框会重置">
          <Range value={straighten} onChange={(value) => rework({ straighten: value })} min={-15} max={15} step={0.5} ariaLabel="倾斜校正" />
        </Field>
        <div className="row" style={{ marginTop: 4 }}>
          <Button variant={flipH ? 'primary' : 'ghost'} onClick={() => rework({ flipH: !flipH })} disabled={!orig}>
            水平翻转
          </Button>
          <Button variant={flipV ? 'primary' : 'ghost'} onClick={() => rework({ flipV: !flipV })} disabled={!orig}>
            垂直翻转
          </Button>
          <Button variant="ghost" onClick={() => src && setCrop(defaultCrop(src, ratio))} disabled={!src}>
            重置裁剪框
          </Button>
        </div>
      </Panel>

      <Panel
        title="框选裁剪区域"
        action={<span className="chip">{crop.w > 0 ? `${Math.round(crop.w)} × ${Math.round(crop.h)} px` : '未选图'}</span>}
      >
        {src ? (
          <div
            ref={stageRef}
            style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', touchAction: 'none', cursor: 'crosshair', lineHeight: 0 }}
            onPointerDown={(event) => beginDrag(event, 'new')}
          >
            <canvas ref={viewRef} style={{ maxWidth: '100%', borderRadius: 8, display: 'block' }} />
            <div
              style={{
                position: 'absolute',
                ...boxStyle,
                boxShadow: '0 0 0 9999px rgba(15,23,42,0.45)',
                outline: '1.5px solid #38bdf8',
                cursor: 'move',
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
                backgroundSize: '33.33% 33.33%',
              }}
              onPointerDown={(event) => beginDrag(event, 'move')}
            >
              {HANDLES.map(([mode, style]) => (
                <span
                  key={mode}
                  style={{
                    position: 'absolute',
                    width: 12,
                    height: 12,
                    background: '#38bdf8',
                    border: '2px solid #fff',
                    borderRadius: 3,
                    ...style,
                  }}
                  onPointerDown={(event) => beginDrag(event, mode)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>先选一张图片，然后在图上按住拖拽框选保留区域</div>
        )}
        <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>
          操作：空白处拖拽重新框选，拖动框内移动位置，拖四角改大小。
        </div>
      </Panel>

      <Panel title="导出设置">
        <div className="grid2">
          <Field label="输出宽度（px）" hint="留空则按裁剪区域原始像素导出">
            <Input value={outW} onChange={setOutW} type="number" min={1} placeholder={crop.w ? String(Math.round(crop.w)) : '原尺寸'} />
          </Field>
          <Field label="格式">
            <Select
              value={format}
              onChange={setFormat}
              options={[
                { value: 'image/png', label: 'PNG（无损 / 透明）' },
                { value: 'image/jpeg', label: 'JPG（体积小）' },
                { value: 'image/webp', label: 'WebP（更小）' },
              ]}
            />
          </Field>
        </div>
        {format !== 'image/png' && (
          <Field label={`质量 ${quality}%`}>
            <Range value={quality} onChange={setQuality} min={40} max={100} step={1} ariaLabel="导出质量" />
          </Field>
        )}
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={exportImage} disabled={!src || busy}>
            {busy ? '处理中…' : '生成图片'}
          </Button>
          <Button variant="ghost" onClick={download} disabled={!result}>
            下载
          </Button>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={<span className="chip">{result ? `${result.w} × ${result.h} · ${formatFileSize(result.bytes)}` : '未生成'}</span>}
      >
        {result ? (
          <img src={result.url} alt="裁剪结果" style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 10 }} />
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>框选好区域后点「生成图片」预览</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>旋转与倾斜校正先在原尺寸画布上重绘，再在重绘结果上裁剪，不损失清晰度。</li>
          <li>选 JPG 时透明区域会填成白色；需要透明背景请用 PNG。</li>
          <li>输出宽度等比缩放，不做变形；想更清晰直接填更大的值。</li>
          <li>全程本机 canvas 处理，图片不会上传。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
