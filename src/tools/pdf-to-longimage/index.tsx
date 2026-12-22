import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { openPdf, renderPage } from '../../shared/runtime/pdfjs'
import { parsePageRange } from '../../shared/runtime/pageRange'

export default function PdfToLongImageTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('')
  const [scale, setScale] = useState('2')
  const [gap, setGap] = useState(16)
  const [bg, setBg] = useState('#ffffff')
  const [bgMode, setBgMode] = useState<'auto' | 'custom'>('auto')
  const [preview, setPreview] = useState('')
  const [sizeText, setSizeText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const load = async (picked: File[]) => {
    const f = picked[0]
    if (!f) return
    setBusy(true); setError(''); setPreview(''); setSizeText('')
    try {
      const { pageCount: total } = await openPdf(await f.arrayBuffer())
      setFile(f); setPageCount(total); setRange('')
    } catch (err) {
      setError('PDF 解析失败：' + (err instanceof Error ? err.message : String(err)))
    } finally { setBusy(false) }
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setError(''); setSizeText('')
    try {
      const { doc } = await openPdf(await file.arrayBuffer())
      const pages = parsePageRange(range, doc.numPages)
      const canvases: HTMLCanvasElement[] = []
      for (const p of pages) {
        canvases.push(await renderPage(doc, p, Number(scale)))
      }
      const width = Math.max(...canvases.map((c) => c.width))
      const height = canvases.reduce((n, c) => n + c.height, 0) + gap * Math.max(0, canvases.length - 1)
      if (height > 16000 || width > 16000) {
        throw new Error(`长图尺寸 ${width}×${height} 超出浏览器上限（16000px），请降低清晰度或减少页数`)
      }
      const out = document.createElement('canvas')
      out.width = width
      out.height = height
      const ctx = out.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      ctx.fillStyle = bgMode === 'auto' ? '#ffffff' : bg
      ctx.fillRect(0, 0, width, height)
      let y = 0
      for (const c of canvases) {
        ctx.drawImage(c, Math.round((width - c.width) / 2), y)
        y += c.height + gap
      }
      const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('图片编码失败')
      if (preview) URL.revokeObjectURL(preview)
      setPreview(URL.createObjectURL(blob))
      setSizeText(`${width} × ${height} · ${formatFileSize(blob.size)}`)
      downloadBlob(blob, (file.name || 'document').replace(/\.pdf$/i, '') + '-long.png')
      toast('长图已生成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="把 PDF 各页纵向拼成一张长图，清晰度越高文件越大，浏览器画布上限 16000px。文件不上传服务器">
      <Panel title="选择 PDF">
        <FilePicker
          accept="application/pdf,.pdf"
          iconName="file"
          label="选择 PDF 文件"
          fileName={file?.name}
          fileMeta={file ? `${pageCount} 页 · ${formatFileSize(file.size)}` : undefined}
          busy={busy}
          onFiles={(files) => { void load(files) }}
        />
      </Panel>

      <Panel title="拼接设置">
        <div className="grid2">
          <Field label="页码范围" hint="留空表示全部页">
            <Input value={range} onChange={setRange} placeholder={pageCount ? `1-${pageCount}` : '全部'} />
          </Field>
          <Field label="清晰度">
            <Select
              value={scale}
              onChange={setScale}
              options={[{ value: '1', label: '72 DPI' }, { value: '2', label: '144 DPI' }, { value: '3', label: '216 DPI' }]}
              ariaLabel="清晰度"
            />
          </Field>
          <Field label="页间距（px）">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={gap} onChange={setGap} min={0} max={80} ariaLabel="页间距" />
              <span className="mono faint" style={{ minWidth: 32 }}>{gap}</span>
            </div>
          </Field>
          <Field label="背景">
            <div className="row" style={{ gap: 8, alignItems: 'center' }}>
              <Select
                value={bgMode}
                onChange={(v) => setBgMode(v as 'auto' | 'custom')}
                options={[{ value: 'auto', label: '白色' }, { value: 'custom', label: '自定义' }]}
                ariaLabel="背景"
              />
              {bgMode === 'custom' && <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="背景色" />}
            </div>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '拼接中…' : '生成并下载长图'}</Button>
          {sizeText && <span className="chip">{sizeText}</span>}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {preview && (
        <Panel title="预览">
          <div style={{ maxHeight: 560, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
            <img src={preview} alt="PDF 长图预览" style={{ width: '100%', display: 'block' }} />
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
