import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob, bytesToBlob } from '../../shared/lib/file-crypto'
import { embedCjkFont } from '../../shared/runtime/pdfFont'

type Pos = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'

const POSITIONS: { value: Pos; label: string }[] = [
  { value: 'bottom-center', label: '页脚居中' },
  { value: 'bottom-right', label: '页脚右侧' },
  { value: 'bottom-left', label: '页脚左侧' },
  { value: 'top-center', label: '页眉居中' },
  { value: 'top-right', label: '页眉右侧' },
]

export default function PdfPageNumberTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [template, setTemplate] = useState('第 {n} 页 / 共 {total} 页')
  const [size, setSize] = useState(10)
  const [start, setStart] = useState('1')
  const [pos, setPos] = useState<Pos>('bottom-center')
  const [margin, setMargin] = useState(24)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const toast = useToast()

  const load = async (picked: File[]) => {
    const f = picked[0]
    if (!f) return
    setBusy(true); setError(''); setNote('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true })
      setFile(f); setPageCount(doc.getPageCount())
    } catch (err) {
      setError('PDF 读取失败：' + (err instanceof Error ? err.message : String(err)))
    } finally { setBusy(false) }
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setError(''); setNote('')
    try {
      const { PDFDocument, rgb } = await import('pdf-lib')
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })
      let font
      try {
        font = await embedCjkFont(doc)
      } catch {
        font = await doc.embedFont('Helvetica')
        setNote('中文字体加载失败，已回退为英文内置字体，模板里的中文会显示异常。')
      }
      const pages = doc.getPages()
      const startNo = Math.max(0, Number(start) || 1)
      const total = startNo + pages.length - 1

      pages.forEach((page, i) => {
        const n = startNo + i
        const label = template.replace(/\{n\}/g, String(n)).replace(/\{total\}/g, String(total))
        const w = font.widthOfTextAtSize(label, size)
        const { width, height } = page.getSize()
        let x = (width - w) / 2
        let y = margin
        if (pos === 'bottom-right') x = width - w - margin
        if (pos === 'bottom-left') x = margin
        if (pos === 'top-center') y = height - margin - size
        if (pos === 'top-right') { x = width - w - margin; y = height - margin - size }
        page.drawText(label, { x, y, size, font, color: rgb(0.25, 0.25, 0.28) })
      })

      const out = await doc.save()
      downloadBlob(bytesToBlob(out, 'application/pdf'), (file.name || 'document').replace(/\.pdf$/i, '') + '-numbered.pdf')
      setNote(`已为 ${pages.length} 页加页码（${startNo}–${total}）`)
      toast('页码已添加', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加页码失败，文件可能已加密')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="给 PDF 每页叠加页码或页脚文字，支持 {n} 当前页码与 {total} 总页数占位符，本地生成新文件">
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

      <Panel title="页码设置">
        <div className="grid2">
          <Field label="文字模板" hint="可用 {n} 与 {total}">
            <Input value={template} onChange={setTemplate} placeholder="第 {n} 页 / 共 {total} 页" />
          </Field>
          <Field label="位置">
            <Select value={pos} onChange={(v) => setPos(v as Pos)} options={POSITIONS} ariaLabel="位置" />
          </Field>
          <Field label="起始编号">
            <Input type="number" value={start} min={0} onChange={setStart} />
          </Field>
          <Field label="字号">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={size} onChange={setSize} min={6} max={24} ariaLabel="字号" />
              <span className="mono faint" style={{ minWidth: 32 }}>{size}</span>
            </div>
          </Field>
          <Field label="边距">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={margin} onChange={setMargin} min={8} max={80} ariaLabel="边距" />
              <span className="mono faint" style={{ minWidth: 32 }}>{margin}</span>
            </div>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '处理中…' : '加页码并下载'}</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        {note && <p className="faint" style={{ marginTop: 10 }}>{note}</p>}
      </Panel>
    </ToolLayout>
  )
}
