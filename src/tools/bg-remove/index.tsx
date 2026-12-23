import { useCallback, useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { applyAlpha, autoSegment } from './segment'

const toHex = (rgb: [number, number, number]) =>
  `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality)
    } catch {
      resolve(null)
    }
  })

export default function BgRemoveTool() {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [tolerance, setTolerance] = useState('90')
  const [feather, setFeather] = useState('2')
  const [shrink, setShrink] = useState('1')
  const [clean, setClean] = useState('on')
  const [maxSide, setMaxSide] = useState('1600')
  const [stats, setStats] = useState<{ ratio: number; reference: string; spread: number } | null>(null)
  const [dims, setDims] = useState('')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sourceRef = useRef<ImageData | null>(null)
  const toast = useToast()

  const run = useCallback(() => {
    const source = sourceRef.current
    const canvas = canvasRef.current
    if (!source || !canvas) return
    setBusy(true)
    setError('')
    const timer = window.setTimeout(() => {
      try {
        const result = autoSegment(source.data, source.width, source.height, {
          tolerance: Number(tolerance),
          feather: Number(feather),
          shrink: Number(shrink),
          cleanSpecks: clean === 'on',
        })
        const merged = applyAlpha(source.data, result.alpha)
        const out = new ImageData(merged, source.width, source.height)
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('当前浏览器不支持 Canvas')
        canvas.width = source.width
        canvas.height = source.height
        ctx.putImageData(out, 0, 0)
        setStats({
          ratio: result.backgroundRatio,
          reference: toHex(result.reference),
          spread: result.borderSpread,
        })
        if (result.borderSpread > 46) {
          setInfo('这张图边缘颜色差异较大，可能是复杂背景；如果主体被误删，试着降低容差或改用涂抹类工具。')
        } else if (result.backgroundRatio < 0.05) {
          setInfo('几乎没识别出背景，可能背景和主体颜色接近。可以提高容差，或换一张背景更干净的图。')
        } else if (result.backgroundRatio > 0.95) {
          setInfo('背景占比过高（主体可能被整体删掉），建议降低容差再试。')
        } else {
          setInfo('')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '抠图失败')
      } finally {
        setBusy(false)
      }
    }, 16)
    return () => window.clearTimeout(timer)
  }, [tolerance, feather, shrink, clean])

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setError('')
    setInfo('')
    setStats(null)
    setBusy(true)
    try {
      if (!picked.type.startsWith('image/')) throw new Error('请选择图片文件')
      const limit = Number(maxSide)
      const bitmap = await createImageBitmap(picked)
      const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height))
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const work = document.createElement('canvas')
      work.width = width
      work.height = height
      const ctx = work.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.drawImage(bitmap, 0, 0, width, height)
      bitmap.close?.()
      sourceRef.current = ctx.getImageData(0, 0, width, height)
      setFile(picked)
      setDims(`${width}×${height}${scale < 1 ? '（已等比缩小处理）' : ''}`)
    } catch (err) {
      sourceRef.current = null
      setError(err instanceof Error ? err.message : '图片读取失败')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!sourceRef.current) return
    const cleanup = run()
    return cleanup
  }, [run, file])

  const downloadPng = async () => {
    const canvas = canvasRef.current
    if (!canvas || !sourceRef.current) return
    const blob = await canvasToBlob(canvas, 'image/png')
    if (!blob) {
      setError('导出失败，浏览器不支持该格式')
      return
    }
    downloadBlob(blob, `${(file?.name ?? 'image').replace(/\.[^.]+$/, '')}-透明底.png`)
    toast('透明 PNG 已导出', 'success')
  }

  const downloadJpg = async (background: string) => {
    const source = sourceRef.current
    const canvas = canvasRef.current
    if (!source || !canvas) return
    const flat = document.createElement('canvas')
    flat.width = source.width
    flat.height = source.height
    const ctx = flat.getContext('2d')
    if (!ctx) {
      setError('当前浏览器不支持 Canvas')
      return
    }
    ctx.fillStyle = background
    ctx.fillRect(0, 0, flat.width, flat.height)
    ctx.drawImage(canvas, 0, 0)
    const blob = await canvasToBlob(flat, 'image/jpeg', 0.92)
    if (!blob) {
      setError('导出失败，浏览器不支持该格式')
      return
    }
    downloadBlob(blob, `${(file?.name ?? 'image').replace(/\.[^.]+$/, '')}-${background === '#ffffff' ? '白底' : '自定义底'}.jpg`)
    toast('JPG 已导出', 'success')
  }

  return (
    <ToolLayout title="一键抠图（背景去除）" description="以四边背景色为参考做连通域扩展，纯本地运算，输出透明 PNG。适合纯色、渐变、影棚背景">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择要抠图的图片"
          hint="支持 JPG / PNG / WebP，图片不会上传"
          fileName={file?.name}
          fileMeta={file ? `${dims} · ${formatFileSize(file.size)}` : undefined}
          busy={busy}
          onFiles={(files) => void load(files)}
        />
        <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>
          抠图效果取决于背景是否干净：白墙、影棚布、纯色商品托盘的识别率最高；毛发、玻璃、半透明物体请谨慎使用。
        </div>
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="颜色容差" hint="主体被删就调小，残留背景就调大">
            <Select
              value={tolerance}
              onChange={setTolerance}
              options={[
                { value: '45', label: '保守 45' },
                { value: '70', label: '较稳 70' },
                { value: '90', label: '标准 90' },
                { value: '120', label: '激进 120' },
              ]}
            />
          </Field>
          <Field label="边缘羽化">
            <Select
              value={feather}
              onChange={setFeather}
              options={[
                { value: '0', label: '不羽化（硬边）' },
                { value: '2', label: '轻微 2px' },
                { value: '5', label: '柔和 5px' },
              ]}
            />
          </Field>
          <Field label="边缘收缩" hint="去掉残留的背景亮边">
            <Select
              value={shrink}
              onChange={setShrink}
              options={[
                { value: '0', label: '不收缩' },
                { value: '1', label: '收缩 1px' },
                { value: '2', label: '收缩 2px' },
              ]}
            />
          </Field>
          <Field label="清理碎块">
            <Select
              value={clean}
              onChange={setClean}
              options={[
                { value: 'on', label: '清掉孤立小噪点' },
                { value: 'off', label: '保留全部前景' },
              ]}
            />
          </Field>
          <Field label="处理分辨率上限" hint="越大越清晰但更慢">
            <Select
              value={maxSide}
              onChange={setMaxSide}
              options={[
                { value: '1200', label: '1200px（快）' },
                { value: '1600', label: '1600px（推荐）' },
                { value: '2400', label: '2400px（慢）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <Button onClick={() => run()} disabled={!sourceRef.current || busy}>{busy ? '处理中…' : '重新计算'}</Button>
          <Button variant="ghost" onClick={() => void downloadPng()} disabled={!stats || busy}>下载透明 PNG</Button>
          <Button variant="ghost" onClick={() => void downloadJpg('#ffffff')} disabled={!stats || busy}>白底 JPG</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {info && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--warn, #b45309)' }}>{info}</div>}
      </Panel>

      <Panel
        title="结果预览"
        action={stats ? <span className="chip">背景占 {(stats.ratio * 100).toFixed(1)}% · 参考色 {stats.reference}</span> : undefined}
      >
        <div
          style={{
            backgroundImage:
              'linear-gradient(45deg,#e9eef5 25%,transparent 25%),linear-gradient(-45deg,#e9eef5 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e9eef5 75%),linear-gradient(-45deg,transparent 75%,#e9eef5 75%)',
            backgroundSize: '18px 18px',
            backgroundPosition: '0 0,0 9px,9px -9px,-9px 0',
            borderRadius: 10,
            padding: 8,
            border: '1px solid var(--border)',
          }}
        >
          <canvas ref={canvasRef} style={{ display: 'block', width: '100%', maxWidth: 620, height: 'auto' }} />
        </div>
        {!stats && !error && <div className="faint" style={{ fontSize: 13, marginTop: 10 }}>选一张图片，抠图会自动开始</div>}
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>算法从图片四边向内部扩散同色区域，所以主体必须完整地位于画面中间，且不要贴边。</li>
          <li>没有加载任何神经网络模型，因此不擅长抠头发丝、纱、玻璃、烟雾这类半透明边缘。</li>
          <li>背景是复杂纹理或多色渐变时，可以先把容差调低分几次处理，或改用支持涂抹的工具。</li>
          <li>全程在浏览器内存里完成，图片不会离开你的电脑。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
