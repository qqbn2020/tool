import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { openPdf, renderPage } from '../../shared/runtime/pdfjs'
import { parsePageRange } from '../../shared/runtime/pageRange'

const SCALES = [
  { value: '1', label: '72 DPI（屏幕预览）' },
  { value: '2', label: '144 DPI（清晰）' },
  { value: '3', label: '216 DPI（印刷感）' },
  { value: '4', label: '288 DPI（高清）' },
]

export default function PdfToImageTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('')
  const [scale, setScale] = useState('2')
  const [format, setFormat] = useState<'png' | 'jpg'>('png')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [previews, setPreviews] = useState<string[]>([])
  const toast = useToast()

  const load = async (picked: File[]) => {
    const picked0 = picked[0]
    if (!picked0) return
    setError(''); setPreviews([]); setBusy(true)
    try {
      const { pageCount: total } = await openPdf(await picked0.arrayBuffer())
      setFile(picked0); setPageCount(total); setRange(total > 0 ? `1-${total}` : '1')
    } catch (err) {
      setError('PDF 解析失败：' + (err instanceof Error ? err.message : String(err)))
      setFile(null)
    } finally { setBusy(false) }
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setError(''); setPreviews([])
    try {
      const { doc } = await openPdf(await file.arrayBuffer())
      const pages = parsePageRange(range, doc.numPages)
      const mime = format === 'png' ? 'image/png' : 'image/jpeg'
      const files: { name: string; data: Uint8Array }[] = []
      const base = file.name.replace(/\.pdf$/i, '')
      for (const [i, pageNo] of pages.entries()) {
        setProgress(`正在渲染第 ${pageNo} 页（${i + 1}/${pages.length}）…`)
        const canvas = await renderPage(doc, pageNo, Number(scale))
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.92))
        if (!blob) throw new Error('图片编码失败')
        files.push({ name: `${base}-p${pageNo}.${format}`, data: new Uint8Array(await blob.arrayBuffer()) })
      }

      if (files.length === 1) {
        downloadBlob(new Blob([files[0].data as unknown as BlobPart], { type: mime }), files[0].name)
      } else {
        const { zipSync } = await import('fflate')
        const zip = zipSync(Object.fromEntries(files.map((f) => [f.name, f.data])))
        downloadBlob(new Blob([zip as unknown as BlobPart], { type: 'application/zip' }), `${base}-images.zip`)
      }

      const shot = files.slice(0, 3).map((f) => URL.createObjectURL(new Blob([f.data as unknown as BlobPart], { type: mime })))
      setPreviews(shot)
      setProgress(`完成：${files.length} 张图片已${files.length === 1 ? '下载' : '打包为 ZIP 下载'}`)
      toast('转换完成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="在浏览器本地把 PDF 逐页渲染成图片，清晰度最高 288 DPI。文件不上传服务器，加密 PDF 暂不支持">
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

      <Panel title="输出设置">
        <div className="grid2">
          <Field label="页码范围" hint="全部页直接填 1-末页；支持 1,3,5-8 写法">
            <Input value={range} onChange={setRange} placeholder={pageCount ? `1-${pageCount}` : '1-3,5'} />
          </Field>
          <Field label="清晰度">
            <Select value={scale} onChange={setScale} options={SCALES} ariaLabel="清晰度" />
          </Field>
          <Field label="图片格式">
            <Select
              value={format}
              onChange={(v) => setFormat(v as 'png' | 'jpg')}
              options={[{ value: 'png', label: 'PNG（无损）' }, { value: 'jpg', label: 'JPG（更小）' }]}
              ariaLabel="图片格式"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '处理中…' : '转换并下载'}</Button>
          {pageCount > 0 && <span className="chip">{pageCount} 页</span>}
        </div>
        {progress && <p className="faint" style={{ marginTop: 10 }}>{progress}</p>}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {previews.length > 0 && (
        <Panel title="预览（前 3 页）">
          <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
            {previews.map((src, i) => (
              <img key={src} src={src} alt={`第 ${i + 1} 张预览`} style={{ maxWidth: 260, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }} />
            ))}
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
