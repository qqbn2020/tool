import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/ToolLayout'
import Panel from '../components/Panel'
import { Button, Field, Range, Select, Input } from '../components/Controls'
import FilePicker from '../components/FilePicker'
import { useToast } from '../components/Toast'

export interface FxControl {
  key: string
  label: string
  type: 'range' | 'color' | 'number' | 'select' | 'text'
  def: string
  min?: number
  max?: number
  step?: number
  options?: { value: string; label: string }[]
}

export interface ImageFxToolProps {
  description: string
  controls?: FxControl[]
  /** 在原图绘制到画布后调用，可直接操作 ctx 像素或叠加内容 */
  process: (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) => void
  notes?: string
  /** 下载扩展名，默认 png */
  ext?: string
  accept?: string
}

/** 通用单图处理：上传图片 → 参数控件 → Canvas 处理 → 预览 + 下载 */
export default function ImageFxTool({ description, controls = [], process, notes, ext = 'png', accept = 'image/*' }: ImageFxToolProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('image')
  const [err, setErr] = useState('')
  const [raw, setRaw] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const c of controls) o[c.key] = c.def
    return o
  })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const urlRef = useRef('')
  const toast = useToast()

  useEffect(() => {
    return () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current) }
  }, [])

  const onFile = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setErr('请选择图片文件'); return }
    setErr('')
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = url
      setImage(img)
      setFileName(file.name.replace(/\.[^.]+$/, ''))
    }
    img.onerror = () => { URL.revokeObjectURL(url); setErr('图片解析失败，请换一张试试') }
    img.src = url
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    const w = image.naturalWidth
    const h = image.naturalHeight
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(image, 0, 0)
    try { process(ctx, w, h, raw); setErr('') }
    catch (e) { setErr('处理失败：' + (e instanceof Error ? e.message : String(e))) }
  }, [image, raw, process])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const mime = ext === 'jpg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png'
    canvas.toBlob((blob) => {
      if (!blob) { toast('导出失败', 'error'); return }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${fileName}-${ext}.${ext}`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast('已下载', 'success')
    }, mime, 0.92)
  }

  return (
    <ToolLayout description={description}>
      <Panel title="选择图片">
        <FilePicker
          accept={accept}
          iconName="image"
          label="选择图片"
          hint="支持 JPG / PNG / WebP / GIF，也可直接把图片拖进来"
          fileName={image ? fileName : undefined}
          fileMeta={image ? `${image.naturalWidth} × ${image.naturalHeight}` : undefined}
          onFiles={(files) => onFile(files[0])}
        />
        {err && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{err}</p>}
      </Panel>

      {controls.length > 0 && (
        <Panel title="参数">
          <div className="grid2">
            {controls.map((c) => (
              <Field key={c.key} label={c.label}>
                {c.type === 'range' ? (
                  <div className="row" style={{ gap: 10, alignItems: 'center' }}>
                    <Range value={Number(raw[c.key])} min={c.min ?? 0} max={c.max ?? 100} step={c.step ?? 1}
                      onChange={(x) => setRaw((p) => ({ ...p, [c.key]: String(x) }))} ariaLabel={c.label} />
                    <span className="mono faint" style={{ minWidth: 44 }}>{raw[c.key]}</span>
                  </div>
                ) : c.type === 'color' ? (
                  <input type="color" value={raw[c.key]} onChange={(e) => setRaw((p) => ({ ...p, [c.key]: e.target.value }))} />
                ) : c.type === 'select' ? (
                  <Select value={raw[c.key]} options={c.options || []}
                    onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                ) : c.type === 'number' ? (
                  <Input type="number" value={raw[c.key]} min={c.min} max={c.max} step={c.step}
                    onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                ) : (
                  <Input value={raw[c.key]} onChange={(x) => setRaw((p) => ({ ...p, [c.key]: x }))} ariaLabel={c.label} />
                )}
              </Field>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="预览" action={<Button onClick={download} disabled={!image}>下载图片</Button>}>
        <div style={{ overflow: 'auto', maxHeight: 520, textAlign: 'center' }}>
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto', display: 'inline-block' }} />
        </div>
        {notes && <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>{notes}</p>}
      </Panel>
    </ToolLayout>
  )
}
