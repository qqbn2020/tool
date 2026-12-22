import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'

type OutFmt = 'keep' | 'jpeg' | 'webp' | 'png'

export default function ImageBatchTool() {
  const [files, setFiles] = useState<File[]>([])
  const [maxWidth, setMaxWidth] = useState('1920')
  const [quality, setQuality] = useState('0.85')
  const [fmt, setFmt] = useState<OutFmt>('keep')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [stats, setStats] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const convert = async () => {
    if (files.length === 0) return
    setBusy(true); setError(''); setStats(''); setProgress('')
    try {
      const out: Record<string, Uint8Array> = {}
      let inBytes = 0
      let outBytes = 0
      for (const [i, file] of files.entries()) {
        setProgress(`处理第 ${i + 1}/${files.length} 张：${file.name}`)
        inBytes += file.size
        const url = URL.createObjectURL(file)
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image()
          im.onload = () => resolve(im)
          im.onerror = () => reject(new Error(`${file.name} 无法解析`))
          im.src = url
        })
        const limit = Math.max(64, Number(maxWidth) || 1920)
        const ratio = Math.min(1, limit / img.naturalWidth)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
        canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Canvas 不可用')
        if (fmt !== 'keep' || /jpe?g/i.test(file.type)) {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(url)

        const targetType = fmt === 'keep' ? (file.type || 'image/png') : `image/${fmt}`
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, targetType, Number(quality) || 0.85))
        if (!blob) throw new Error('编码失败')
        outBytes += blob.size
        const ext = targetType === 'image/jpeg' ? 'jpg' : targetType.split('/')[1]?.replace('+xml', '') || 'png'
        const base = file.name.replace(/\.[^.]+$/, '')
        let name = `${base}.${ext}`
        let n = 1
        while (out[name]) name = `${base}-${n++}.${ext}`
        out[name] = new Uint8Array(await blob.arrayBuffer())
      }

      const { zipSync } = await import('fflate')
      const zip = zipSync(out)
      downloadBlob(new Blob([zip as unknown as BlobPart], { type: 'application/zip' }), 'images-batch.zip')
      const saved = inBytes > 0 ? Math.max(0, Math.round((1 - outBytes / inBytes) * 100)) : 0
      setStats(`${files.length} 张 · ${formatFileSize(inBytes)} → ${formatFileSize(outBytes)}（节省 ${saved}%）`)
      setProgress('完成，ZIP 已开始下载')
      toast('批量处理完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="批量缩放、压缩和转格式，按最长边限制尺寸，导出 ZIP。图片始终在本地处理，不上传服务器">
      <Panel title="选择图片" action={<span className="chip">{files.length} 张</span>}>
        <FilePicker
          accept="image/*"
          multiple
          iconName="image"
          label="选择多张图片"
          onFiles={(picked) => { setFiles((prev) => [...prev, ...picked.filter((f) => f.type.startsWith('image/'))]); setStats('') }}
          busy={busy}
        />
        {files.length > 0 && (
          <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
            <span className="faint">
              合计 {formatFileSize(files.reduce((n, f) => n + f.size, 0))}，最大单张 {formatFileSize(Math.max(...files.map((f) => f.size)))}
            </span>
            <Button variant="ghost" onClick={() => { setFiles([]); setStats('') }} disabled={busy}>清空</Button>
          </div>
        )}
      </Panel>

      <Panel title="处理参数">
        <div className="grid2">
          <Field label="最长边限制（px）" hint="大于该值的图片会等比缩小">
            <Input type="number" value={maxWidth} onChange={setMaxWidth} min={64} max={8000} step={64} />
          </Field>
          <Field label="输出格式">
            <Select
              value={fmt}
              onChange={(v) => setFmt(v as OutFmt)}
              options={[
                { value: 'keep', label: '保持原格式' },
                { value: 'jpeg', label: 'JPG（体积小）' },
                { value: 'webp', label: 'WebP（更小）' },
                { value: 'png', label: 'PNG（无损）' },
              ]}
              ariaLabel="输出格式"
            />
          </Field>
          <Field label="质量（0.5–0.95）">
            <Input type="number" value={quality} onChange={setQuality} min={0.5} max={0.95} step={0.05} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void convert()} disabled={files.length === 0 || busy}>{busy ? '处理中…' : '处理并下载 ZIP'}</Button>
          {stats && <span className="chip">{stats}</span>}
        </div>
        {progress && <p className="faint" style={{ marginTop: 10 }}>{progress}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>
    </ToolLayout>
  )
}
