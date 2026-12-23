import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { colorTransfer, presetFilter, type Preset } from './style'

const PRESETS: Array<{ value: Preset; label: string }> = [
  { value: 'oil', label: '油画笔触' },
  { value: 'watercolor', label: '清透水彩' },
  { value: 'sketch', label: '铅笔素描' },
  { value: 'ukiyoe', label: '浮世绘版画' },
  { value: 'cyber', label: '赛博霓虹' },
  { value: 'film', label: '复古胶片' },
]

const MAX_SIDE = 1600

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality)
    } catch {
      resolve(null)
    }
  })

const readImage = async (file: File, limit: number) => {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持 Canvas')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close?.()
  return { data: ctx.getImageData(0, 0, width, height), canvas }
}

export default function StyleTransferTool() {
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState('')
  const [original, setOriginal] = useState('')
  const [result, setResult] = useState('')
  const [mode, setMode] = useState('preset')
  const [preset, setPreset] = useState<Preset>('oil')
  const [strength, setStrength] = useState('80')
  const [texture, setTexture] = useState('25')
  const [styleFile, setStyleFile] = useState<File | null>(null)
  const [styleMeta, setStyleMeta] = useState('')
  const [format, setFormat] = useState('png')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const sourceRef = useRef<ImageData | null>(null)
  const styleRef = useRef<ImageData | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const toast = useToast()

  const loadSource = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setBusy(true)
    setError('')
    setResult('')
    setNotice('')
    try {
      if (!picked.type.startsWith('image/')) throw new Error('请选择图片文件')
      const { data, canvas } = await readImage(picked, MAX_SIDE)
      sourceRef.current = data
      setFile(picked)
      setMeta(`${data.width}×${data.height} · ${formatFileSize(picked.size)}`)
      setOriginal(canvas.toDataURL('image/jpeg', 0.85))
    } catch (err) {
      sourceRef.current = null
      setError(err instanceof Error ? err.message : '原图读取失败')
    } finally {
      setBusy(false)
    }
  }

  const loadStyle = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setBusy(true)
    setError('')
    try {
      if (!picked.type.startsWith('image/')) throw new Error('请选择图片文件')
      const { data } = await readImage(picked, 320)
      styleRef.current = data
      setStyleFile(picked)
      setStyleMeta(`${data.width}×${data.height} · ${formatFileSize(picked.size)}`)
    } catch (err) {
      styleRef.current = null
      setError(err instanceof Error ? err.message : '风格图读取失败')
    } finally {
      setBusy(false)
    }
  }

  const run = async () => {
    const source = sourceRef.current
    const canvas = canvasRef.current
    if (!source || !canvas) {
      setError('请先选择原图')
      return
    }
    if (mode === 'reference' && !styleRef.current) {
      setError('参考图模式需要先选一张风格图')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await new Promise((resolve) => setTimeout(resolve, 20))
      const started = performance.now()
      const output =
        mode === 'reference' && styleRef.current
          ? colorTransfer(
              source.data,
              styleRef.current.data,
              source.width,
              source.height,
              Number(strength),
              Number(texture),
              styleRef.current.width,
              styleRef.current.height,
            )
          : presetFilter(source.data, source.width, source.height, preset, Number(strength))

      const imageData = new ImageData(new Uint8ClampedArray(output), source.width, source.height)
      canvas.width = source.width
      canvas.height = source.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.putImageData(imageData, 0, 0)
      setResult(canvas.toDataURL('image/jpeg', 0.9))
      setNotice(`处理完成，用时 ${Math.round(performance.now() - started)}ms`)
      toast('风格化完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败')
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    const canvas = canvasRef.current
    if (!canvas || !canvas.width || !result) {
      setError('还没有结果可下载')
      return
    }
    const isJpeg = format === 'jpeg'
    const blob = await canvasToBlob(canvas, isJpeg ? 'image/jpeg' : 'image/png', isJpeg ? 0.93 : undefined)
    if (!blob) {
      setError('导出失败')
      return
    }
    const tag = mode === 'reference' ? '风格迁移' : PRESETS.find((item) => item.value === preset)?.label ?? '滤镜'
    downloadBlob(blob, `${(file?.name ?? 'image').replace(/\.[^.]+$/, '')}-${tag}.${isJpeg ? 'jpg' : 'png'}`)
    toast('已导出', 'success')
  }

  return (
    <ToolLayout title="风格迁移（参考图 / 预设）" description="参考图模式做 Lab 色彩统计迁移，预设模式用油画、水彩、素描等经典滤镜，全部本地计算">
      <Panel title="原图">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择原图"
          fileName={file?.name}
          fileMeta={meta || undefined}
          busy={busy}
          onFiles={(files) => void loadSource(files)}
        />
      </Panel>

      <Panel title="风格来源">
        <div className="grid2">
          <Field label="模式">
            <Select
              value={mode}
              onChange={setMode}
              options={[
                { value: 'preset', label: '内置预设滤镜' },
                { value: 'reference', label: '参考图色彩迁移' },
              ]}
            />
          </Field>
          {mode === 'preset' ? (
            <Field label="预设">
              <Select value={preset} onChange={(value) => setPreset(value as Preset)} options={PRESETS} />
            </Field>
          ) : (
            <Field label="纹理叠加" hint="取风格图明暗做叠加，0 表示只迁移颜色">
              <Select
                value={texture}
                onChange={setTexture}
                options={[
                  { value: '0', label: '不叠纹理' },
                  { value: '25', label: '轻微 25%' },
                  { value: '55', label: '明显 55%' },
                ]}
              />
            </Field>
          )}
          <Field label="强度">
            <Select
              value={strength}
              onChange={setStrength}
              options={[
                { value: '35', label: '轻 35%' },
                { value: '60', label: '中 60%' },
                { value: '80', label: '强 80%' },
                { value: '100', label: '完全 100%' },
              ]}
            />
          </Field>
          <Field label="导出格式">
            <Select
              value={format}
              onChange={setFormat}
              options={[
                { value: 'png', label: 'PNG' },
                { value: 'jpeg', label: 'JPG' },
              ]}
            />
          </Field>
        </div>

        {mode === 'reference' && (
          <div style={{ marginTop: 12 }}>
            <FilePicker
              accept="image/*"
              iconName="palette"
              label="选择风格参考图"
              hint="风景照、油画、电影截帧都可以，只取色彩与明暗"
              fileName={styleFile?.name}
              fileMeta={styleMeta || undefined}
              busy={busy}
              onFiles={(files) => void loadStyle(files)}
            />
          </div>
        )}

        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <Button onClick={() => void run()} disabled={!sourceRef.current || busy}>{busy ? '处理中…' : '开始处理'}</Button>
          <Button variant="ghost" onClick={() => void download()} disabled={!result || busy}>下载结果</Button>
          {mode === 'reference' && <span className="faint" style={{ fontSize: 12 }}>参考图会被压到 320px 以内做色彩统计</span>}
        </div>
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
              <div className="faint" style={{ fontSize: 13 }}>尚未选择原图</div>
            )}
          </div>
          <div>
            <div className="faint" style={{ fontSize: 12, marginBottom: 6 }}>结果</div>
            {result ? (
              <img src={result} alt="风格化结果" style={{ width: '100%', borderRadius: 10, border: '1px solid var(--border)', display: 'block' }} />
            ) : (
              <div className="faint" style={{ fontSize: 13 }}>点「开始处理」后显示</div>
            )}
          </div>
        </div>
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>参考图模式是 Reinhard 色彩统计迁移：只搬「色调与明暗分布」，不会把风格图的形状搬过来。</li>
          <li>神经网络风格迁移（能把照片变成梵高笔触）需要模型权重，本工具零依赖实现不了，因此用经典滤镜替代。</li>
          <li>素描预设对彩色照片效果最好，纯白背景图会接近全白。</li>
          <li>处理分辨率上限 1600px，超过会自动等比缩小，避免长时间卡住主线程。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
