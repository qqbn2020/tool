import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { openPdf, pageText } from '../../shared/runtime/pdfjs'
import { parsePageRange } from '../../shared/runtime/pageRange'

export default function PdfExtractTextTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('')
  const [sepPages, setSepPages] = useState(true)
  const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const load = async (picked: File[]) => {
    const picked0 = picked[0]
    if (!picked0) return
    setError(''); setOut(''); setBusy(true)
    try {
      const { pageCount: total } = await openPdf(await picked0.arrayBuffer())
      setFile(picked0); setPageCount(total); setRange('')
    } catch (err) {
      setError('PDF 解析失败：' + (err instanceof Error ? err.message : String(err)))
    } finally { setBusy(false) }
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setError(''); setOut('')
    try {
      const { doc } = await openPdf(await file.arrayBuffer())
      const pages = parsePageRange(range, doc.numPages)
      const parts: string[] = []
      for (const pageNo of pages) {
        const text = await pageText(doc, pageNo)
        parts.push(sepPages ? `\n===== 第 ${pageNo} 页 =====\n${text || '（本页没有可提取的文字）'}` : text)
      }
      const joined = parts.join('\n').trim()
      setOut(joined)
      if (!joined.replace(/（本页没有可提取的文字）/g, '').trim()) {
        setError('这些页面没有可提取的文字，可能是扫描件或图片型 PDF，请改用 OCR 识别')
      } else {
        toast(`已提取 ${pages.length} 页文字`, 'success')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '提取失败')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="在浏览器本地提取 PDF 的文字内容，支持中文与英文。图片型 PDF 需要先用 OCR 工具识别">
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

      <Panel title="提取设置">
        <div className="grid2">
          <Field label="页码范围" hint="留空表示全部页">
            <Input value={range} onChange={setRange} placeholder={pageCount ? `1-${pageCount}` : '全部'} />
          </Field>
          <Field label="分页标记">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={sepPages} onChange={(e) => setSepPages(e.target.checked)} />
              <span className="faint">每页前加「第 N 页」分隔行</span>
            </label>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '提取中…' : '提取文字'}</Button>
          <Button
            variant="ghost"
            disabled={!out}
            onClick={() => {
              downloadBlob(new Blob([out], { type: 'text/plain;charset=utf-8' }), `${(file?.name || 'pdf').replace(/\.pdf$/i, '')}.txt`)
              toast('已下载 TXT', 'success')
            }}
          >下载 TXT</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {out && (
        <Panel title="提取结果" action={<span className="chip">{out.length} 字符</span>}>
          <ResultBox value={out} rows={16} />
        </Panel>
      )}
    </ToolLayout>
  )
}
