import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

interface Output {
  url: string
  bytes: number
  width: number
  height: number
  quality: number
  steps: number
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

const drawScaled = (img: HTMLImageElement, width: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round((width * img.naturalHeight) / img.naturalWidth))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

export default function ImageTargetSizeTool() {
  const [fileName, setFileName] = useState('')
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [fileSize, setFileSize] = useState(0)
  const [target, setTarget] = useState('200')
  const [type, setType] = useState('image/jpeg')
  const [maxWidth, setMaxWidth] = useState('')
  const [allowResize, setAllowResize] = useState(true)
  const [result, setResult] = useState<Output | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  const loadFile = (file: File) => {
    setFileName(file.name)
    setFileSize(file.size)
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setImg(image)
      setResult(null)
      setMessage('')
    }
    image.src = url
  }

  const compress = async () => {
    if (!img) return
    const targetBytes = Math.max(1, Number(target) || 200) * 1024
    setBusy(true)
    setMessage('')
    try {
      let steps = 0
      const baseWidth = Math.min(img.naturalWidth, Number(maxWidth) || img.naturalWidth)
      const canvas = drawScaled(img, baseWidth)
      let quality = 0.92
      let blob = await toBlob(canvas, type, quality)
      steps += 1
      let width = canvas.width

      // 第一轮：只调质量
      let low = 0.05
      let high = 0.95
      for (let i = 0; i < 8 && blob && blob.size > targetBytes; i++) {
        quality = (low + high) / 2
        blob = await toBlob(canvas, type, quality)
        steps += 1
        if (!blob) break
        if (blob.size > targetBytes) high = quality
        else low = quality
      }

      // 第二轮：质量到底还超标，就逐步缩尺寸
      if (blob && blob.size > targetBytes && allowResize) {
        let widthScale = 0.9
        while (blob && blob.size > targetBytes && widthScale > 0.15) {
          const nextCanvas = drawScaled(img, Math.max(80, Math.round(baseWidth * widthScale)))
          const nextBlob = await toBlob(nextCanvas, type, Math.min(0.9, quality + 0.05))
          steps += 1
          if (nextBlob) {
            blob = nextBlob
            width = nextCanvas.width
          }
          if (blob && blob.size <= targetBytes) break
          widthScale *= 0.85
        }
        // 尺寸降下来后，再微调一次质量往上靠
        if (blob && blob.size <= targetBytes) {
          const canvas2 = drawScaled(img, width)
          let lo = 0.2
          let hi = 0.95
          for (let i = 0; i < 5; i++) {
            const q = (lo + hi) / 2
            const candidate = await toBlob(canvas2, type, q)
            steps += 1
            if (candidate && candidate.size <= targetBytes) {
              blob = candidate
              quality = q
              lo = q
            } else hi = q
          }
        }
      }

      if (!blob) {
        setMessage('压缩失败，请换一张图或用 JPG / WebP 格式再试。')
        return
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      const outCanvas = drawScaled(img, width)
      setResult({ url, bytes: blob.size, width: outCanvas.width, height: outCanvas.height, quality, steps })
      if (blob.size > targetBytes) {
        setMessage(`已压到 ${formatFileSize(blob.size)}，仍超过 ${target}KB：这张图细节太多，建议允许缩小尺寸或改用 WebP。`)
      }
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!result) return
    const ext = type === 'image/webp' ? 'webp' : type === 'image/png' ? 'png' : 'jpg'
    const link = document.createElement('a')
    link.href = result.url
    link.download = `compressed-${Math.round(result.bytes / 1024)}kb.${ext}`
    link.click()
  }

  const saving = result && fileSize > 0 ? Math.round((1 - result.bytes / fileSize) * 100) : 0

  return (
    <ToolLayout title="指定体积压缩" description="输入目标大小（如 200KB），自动二分搜索质量与尺寸，压到限制以内再下载">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择图片"
          hint="支持 JPG / PNG / WebP，照片类压 JPG 或 WebP 效果最好"
          fileName={fileName}
          fileMeta={img ? `${img.naturalWidth} × ${img.naturalHeight} · ${formatFileSize(fileSize)}` : undefined}
          onFiles={(files) => loadFile(files[0])}
        />
      </Panel>

      <Panel title="压缩目标">
        <div className="grid2">
          <Field label="目标体积（KB）" hint="常见限制：头像 100、附件 200、详情图 500、原图 1024">
            <Input value={target} onChange={setTarget} type="number" min={5} placeholder="200" />
          </Field>
          <Field label="输出格式">
            <Select
              value={type}
              onChange={(value) => { setType(value); setResult(null) }}
              options={[
                { value: 'image/jpeg', label: 'JPG（兼容性最好）' },
                { value: 'image/webp', label: 'WebP（同画质更小）' },
                { value: 'image/png', label: 'PNG（画质无损，体积大）' },
              ]}
            />
          </Field>
          <Field label="最大宽度（px）" hint="留空表示不限制，压缩时先从原尺寸尝试">
            <Input value={maxWidth} onChange={(value) => { setMaxWidth(value); setResult(null) }} type="number" min={80} placeholder="不限" />
          </Field>
          <Field label="允许缩小尺寸" hint="质量压到底还超标时，是否继续缩小分辨率">
            <Select
              value={allowResize ? 'on' : 'off'}
              onChange={(value) => setAllowResize(value === 'on')}
              options={[
                { value: 'on', label: '允许（更容易达标）' },
                { value: 'off', label: '不允许（只调质量）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={compress} disabled={!img || busy}>{busy ? '压缩中…' : '开始压缩'}</Button>
          <Button variant="ghost" onClick={download} disabled={!result}>下载</Button>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={<span className={`chip ${result ? 'chip-ok' : ''}`}>{result ? `${formatFileSize(result.bytes)} · 省 ${saving}%` : '未压缩'}</span>}
      >
        {result ? (
          <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <img src={result.url} alt="压缩结果" style={{ maxWidth: 320, maxHeight: 320, borderRadius: 10, border: '1px solid var(--border)' }} />
            <div style={{ fontSize: 13, lineHeight: 2 }}>
              <div>原始大小：{formatFileSize(fileSize)}</div>
              <div>压缩后：<b>{formatFileSize(result.bytes)}</b></div>
              <div>输出尺寸：{result.width} × {result.height}</div>
              <div>使用质量：{Math.round(result.quality * 100)}%</div>
              <div className="faint">试压次数：{result.steps} 次</div>
            </div>
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>{message || '设好目标体积后点「开始压缩」'}</div>
        )}
        {message && result && <div className="chip chip-warn" style={{ marginTop: 12 }}>{message}</div>}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>先用二分法找「刚好不超标」的质量值，再必要时按比例缩尺寸，最后回补质量。</li>
          <li>PNG 不支持质量参数，压缩只能靠缩尺寸，想要小体积请选 JPG 或 WebP。</li>
          <li>压缩是有损的：反复压缩同一张图会累积失真，建议始终从原图出发。</li>
          <li>全部在本机完成，图片不会上传到任何服务器。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
