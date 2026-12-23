import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { medianDenoise, resize, unsharpMask, type ResampleMethod } from './resample'

/** 输出像素上限，防止内存被一张图吃光 */
const MAX_OUTPUT_PIXELS = 16_000_000

const METHODS: Array<{ value: ResampleMethod; label: string }> = [
  { value: 'lanczos3', label: 'Lanczos3（最锐，推荐）' },
  { value: 'bicubic', label: '双三次（平滑）' },
  { value: 'nearest', label: '最近邻（像素风/硬边）' },
]

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality)
    } catch {
      resolve(null)
    }
  })

export default function ImageUpscaleTool() {
  const [file, setFile] = useState<File | null>(null)
  const [srcSize, setSrcSize] = useState('')
  const [outSize, setOutSize] = useState('')
  const [scale, setScale] = useState('2')
  const [customWidth, setCustomWidth] = useState('')
  const [method, setMethod] = useState<ResampleMethod>('lanczos3')
  const [denoise, setDenoise] = useState('off')
  const [sharpen, setSharpen] = useState('40')
  const [format, setFormat] = useState('png')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [original, setOriginal] = useState('')
  const [result, setResult] = useState('')

  const sourceRef = useRef<ImageData | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toast = useToast()

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError('')
    setResult('')
    setOriginal('')
    setBusy(true)
    try {
      if (!picked.type.startsWith('image/')) throw new Error('请选择图片文件')
      const bitmap = await createImageBitmap(picked)
      if (bitmap.width * bitmap.height > 25_000_000) throw new Error('原图过大（超过 2500 万像素），请先缩小再处理')
      const work = document.createElement('canvas')
      work.width = bitmap.width
      work.height = bitmap.height
      const ctx = work.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close?.()
      sourceRef.current = ctx.getImageData(0, 0, work.width, work.height)
      setFile(picked)
      setSrcSize(`${work.width}×${work.height} · ${formatFileSize(picked.size)}`)
      setCustomWidth(String(work.width))
      setOriginal(work.toDataURL('image/jpeg', 0.85))
      setOutSize('')
    } catch (err) {
      sourceRef.current = null
      setError(err instanceof Error ? err.message : '图片读取失败')
    } finally {
      setBusy(false)
    }
  }

  const targetSize = () => {
    const source = sourceRef.current
    if (!source) return null
    if (customWidth.trim() && scale === 'custom') {
      const width = Math.round(Number(customWidth))
      if (!Number.isFinite(width) || width < 1) return null
      const ratio = width / source.width
      return { width, height: Math.max(1, Math.round(source.height * ratio)) }
    }
    const factor = Number(scale)
    if (!Number.isFinite(factor) || factor <= 0) return null
    return {
      width: Math.max(1, Math.round(source.width * factor)),
      height: Math.max(1, Math.round(source.height * factor)),
    }
  }

  const run = async () => {
    const source = sourceRef.current
    const canvas = canvasRef.current
    const target = targetSize()
    if (!source || !canvas || !target) {
      setError('请检查放大倍数或目标宽度')
      return
    }
    if (target.width * target.height > MAX_OUTPUT_PIXELS) {
      setError(`输出尺寸 ${target.width}×${target.height} 超过 1600 万像素上限，请降低放大倍数`)
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await new Promise((resolve) => setTimeout(resolve, 20))
      const started = performance.now()
      let input = source.data
      const inputW = source.width
      const inputH = source.height

      if (denoise === 'on') {
        input = medianDenoise(source.data, source.width, source.height)
      }

      const downscaling = target.width < inputW
      const resized = resize(input, inputW, inputH, target.width, target.height, method)
      const sharpened = downscaling ? resized.data : unsharpMask(resized.data, resized.width, resized.height, Number(sharpen))

      const out = new ImageData(new Uint8ClampedArray(sharpened), resized.width, resized.height)
      canvas.width = resized.width
      canvas.height = resized.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.putImageData(out, 0, 0)

      setOutSize(`${resized.width}×${resized.height} · ${((resized.width * resized.height) / 1_000_000).toFixed(1)} 百万像素`)
      setResult(canvas.toDataURL('image/png'))
      setNotice(`完成，用时 ${Math.round(performance.now() - started)}ms${downscaling ? '（缩小模式不加锐化）' : ''}`)
      toast('放大完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败')
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.width) {
      setError('还没有可导出的结果')
      return
    }
    const isJpeg = format === 'jpeg'
    const blob = await canvasToBlob(canvas, isJpeg ? 'image/jpeg' : 'image/png', isJpeg ? 0.94 : undefined)
    if (!blob) {
      setError('导出失败，浏览器不支持该格式')
      return
    }
    downloadBlob(blob, `${(file?.name ?? 'image').replace(/\.[^.]+$/, '')}-${canvas.width}x${canvas.height}.${isJpeg ? 'jpg' : 'png'}`)
    toast('已导出', 'success')
  }

  const target = targetSize()

  return (
    <ToolLayout title="超分放大（插值锐化）" description="Lanczos3 重采样放大 2–4 倍并做 USM 锐化，适合把截图、老素材压到印刷尺寸">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择要放大的图片"
          hint="JPG / PNG / WebP，建议原图不超过 2500 万像素"
          fileName={file?.name}
          fileMeta={srcSize || undefined}
          busy={busy}
          onFiles={(files) => void load(files)}
        />
      </Panel>

      <Panel title="放大设置">
        <div className="grid2">
          <Field label="放大倍数">
            <Select
              value={scale}
              onChange={setScale}
              options={[
                { value: '1.5', label: '1.5 倍' },
                { value: '2', label: '2 倍' },
                { value: '3', label: '3 倍' },
                { value: '4', label: '4 倍' },
                { value: 'custom', label: '自定义宽度' },
              ]}
            />
          </Field>
          <Field label="目标宽度（px）" hint="仅自定义宽度时生效">
            <Input value={customWidth} onChange={setCustomWidth} placeholder="2400" />
          </Field>
          <Field label="重采样算法">
            <Select value={method} onChange={(value) => setMethod(value as ResampleMethod)} options={METHODS} />
          </Field>
          <Field label="放大前降噪" hint="老照片、JPEG 噪点多时打开">
            <Select
              value={denoise}
              onChange={setDenoise}
              options={[
                { value: 'off', label: '不降噪' },
                { value: 'on', label: '3×3 中值降噪（较慢）' },
              ]}
            />
          </Field>
          <Field label="锐化强度">
            <Select
              value={sharpen}
              onChange={setSharpen}
              options={[
                { value: '0', label: '不锐化' },
                { value: '25', label: '轻 25' },
                { value: '40', label: '标准 40' },
                { value: '70', label: '强 70' },
              ]}
            />
          </Field>
          <Field label="导出格式">
            <Select
              value={format}
              onChange={setFormat}
              options={[
                { value: 'png', label: 'PNG（无损）' },
                { value: 'jpeg', label: 'JPG（体积小）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <Button onClick={() => void run()} disabled={!sourceRef.current || busy}>{busy ? '处理中…' : '开始放大'}</Button>
          <Button variant="ghost" onClick={() => void download()} disabled={!result || busy}>下载结果</Button>
          {target && <span className="faint" style={{ fontSize: 12 }}>预计输出 {target.width}×{target.height}</span>}
        </div>
        {outSize && <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>结果：{outSize}</div>}
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {notice && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--success, #15803d)' }}>{notice}</div>}
      </Panel>

      <Panel title="对比预览">
        <div className="grid2">
          <div>
            <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>原图</div>
            {original ? (
              <img src={original} alt="原图" style={{ width: '100%', borderRadius: 10, border: '1px solid var(--border)', display: 'block' }} />
            ) : (
              <div className="faint" style={{ fontSize: 13 }}>尚未选择图片</div>
            )}
          </div>
          <div>
            <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>放大结果</div>
            {result ? (
              <img src={result} alt="放大结果" style={{ width: '100%', borderRadius: 10, border: '1px solid var(--border)', display: 'block' }} />
            ) : (
              <div className="faint" style={{ fontSize: 13 }}>点「开始放大」后显示</div>
            )}
          </div>
        </div>
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>这是重采样插值，能把边缘拉得更干净、锐化细节对比，但不会凭空长出不存在的纹理。</li>
          <li>追求「AI 脑补细节」的超分需要神经网络模型，本工具为了纯前端零依赖没有内置。</li>
          <li>输出上限 1600 万像素（比如 4000×4000），超过会直接拒绝，避免浏览器内存崩溃。</li>
          <li>锐化过强会出现白边，印刷物料建议 25–40 即可。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
