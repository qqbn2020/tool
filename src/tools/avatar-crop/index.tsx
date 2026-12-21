import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'

export default function AvatarCropTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [shape, setShape] = useState('circle')
  const [size, setSize] = useState('256')
  const [radius, setRadius] = useState(24)
  const [bg, setBg] = useState('#ffffff')
  const [zoom, setZoom] = useState(100)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [preview, setPreview] = useState('')
  const [bytes, setBytes] = useState(0)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  const loadFile = (file: File) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    setFileName(file.name)
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => setImage(img)
    img.src = url
    urlRef.current = url
  }

  const render = async () => {
    if (!image) return
    const px = Number(size) || 256
    const canvas = document.createElement('canvas')
    canvas.width = px
    canvas.height = px
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (shape !== 'square') {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, px, px)
    }
    ctx.save()
    ctx.beginPath()
    if (shape === 'circle') ctx.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2)
    else if (shape === 'rounded') {
      const r = Math.min(px / 2, (px * radius) / 100)
      ctx.moveTo(r, 0)
      ctx.lineTo(px - r, 0)
      ctx.quadraticCurveTo(px, 0, px, r)
      ctx.lineTo(px, px - r)
      ctx.quadraticCurveTo(px, px, px - r, px)
      ctx.lineTo(r, px)
      ctx.quadraticCurveTo(0, px, 0, px - r)
      ctx.lineTo(0, r)
      ctx.quadraticCurveTo(0, 0, r, 0)
      ctx.closePath()
    } else ctx.rect(0, 0, px, px)
    ctx.clip()
    const scale = (Number(zoom) || 100) / 100
    const side = Math.min(image.naturalWidth, image.naturalHeight) / scale
    const sx = (image.naturalWidth - side) / 2 + (offsetX / 100) * (image.naturalWidth - side) / 2
    const sy = (image.naturalHeight - side) / 2 + (offsetY / 100) * (image.naturalHeight - side) / 2
    ctx.drawImage(image, sx, sy, side, side, 0, 0, px, px)
    ctx.restore()
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return
    setBytes(blob.size)
    const dataUrl = canvas.toDataURL('image/png')
    setPreview(dataUrl)
  }

  const download = () => {
    if (!preview) return
    const link = document.createElement('a')
    link.href = preview
    link.download = `avatar-${size}.png`
    link.click()
  }

  return (
    <ToolLayout
      title="头像裁剪"
      description="居中裁成方形，再按圆形或圆角裁切导出 PNG，社交头像、应用图标都能直接用"
    >
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择图片"
          hint="支持 JPG / PNG / WebP / GIF，也可直接把图片拖进来"
          fileName={fileName}
          fileMeta={image ? `${image.naturalWidth} × ${image.naturalHeight}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="裁剪设置">
        <div className="grid2">
          <Field label="形状">
            <Select
              value={shape}
              onChange={setShape}
              options={[
                { value: 'circle', label: '圆形（微信 / 钉钉）' },
                { value: 'rounded', label: '圆角方形' },
                { value: 'square', label: '正方形（透明底）' },
              ]}
            />
          </Field>
          <Field label="输出尺寸">
            <Select
              value={size}
              onChange={setSize}
              options={[
                { value: '128', label: '128 × 128' },
                { value: '256', label: '256 × 256' },
                { value: '512', label: '512 × 512' },
                { value: '1024', label: '1024 × 1024' },
              ]}
            />
          </Field>
        </div>
        {shape === 'rounded' && (
          <Field label={`圆角 ${radius}%`}>
            <Range value={radius} onChange={setRadius} min={0} max={50} step={1} ariaLabel="圆角百分比" />
          </Field>
        )}
        {shape !== 'square' && (
          <Field label="背景色" hint="圆形/圆角之外区域的颜色，透明底请选正方形">
            <Input value={bg} onChange={setBg} placeholder="#ffffff" />
          </Field>
        )}
        <Field label={`缩放 ${zoom}%`} hint="放大可裁掉边缘多余部分">
          <Range value={zoom} onChange={setZoom} min={100} max={200} step={5} ariaLabel="缩放" />
        </Field>
        <div className="grid2">
          <Field label={`水平偏移 ${offsetX}%`}>
            <Range value={offsetX} onChange={setOffsetX} min={-100} max={100} step={5} ariaLabel="水平偏移" />
          </Field>
          <Field label={`垂直偏移 ${offsetY}%`}>
            <Range value={offsetY} onChange={setOffsetY} min={-100} max={100} step={5} ariaLabel="垂直偏移" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <Button onClick={render} disabled={!image}>
            生成预览
          </Button>
          <Button variant="ghost" onClick={download} disabled={!preview}>
            下载 PNG
          </Button>
        </div>
      </Panel>

      <Panel title="预览" action={<span className="chip">{bytes ? `${(bytes / 1024).toFixed(1)} KB · ${size}×${size}` : '未生成'}</span>}>
        {preview ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <img
              src={preview}
              alt="头像预览"
              style={{ width: 160, height: 160, background: 'var(--surface-3)', borderRadius: shape === 'circle' ? '50%' : shape === 'rounded' ? 12 : 4 }}
            />
            <img src={preview} alt="小尺寸效果" style={{ width: 48, height: 48, borderRadius: shape === 'circle' ? '50%' : 4 }} />
            <img src={preview} alt="极小尺寸效果" style={{ width: 32, height: 32, borderRadius: shape === 'circle' ? '50%' : 2 }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>选图后点「生成预览」，可同时查看 160 / 48 / 32 像素下的效果</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>先按短边居中正方形裁切，再按形状遮罩，所以非正方形原图不会变形。</li>
          <li>圆形与圆角会填一层背景色，需要透明底请选「正方形」并配合其他工具做圆角。</li>
          <li>微信头像建议 256×256 以上，应用图标（PWA / iOS）一般要 512 或 1024。</li>
          <li>处理全在本机 canvas 完成，图片不会上传。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
