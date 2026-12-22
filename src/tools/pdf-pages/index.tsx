import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob, bytesToBlob } from '../../shared/lib/file-crypto'
import { parsePageRange } from '../../shared/runtime/pageRange'

export default function PdfPagesTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [order, setOrder] = useState('')
  const [drop, setDrop] = useState('')
  const [rotate, setRotate] = useState('0')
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
      setFile(f); setPageCount(doc.getPageCount()); setOrder(''); setDrop('')
    } catch (err) {
      setError('PDF 读取失败：' + (err instanceof Error ? err.message : String(err)))
    } finally { setBusy(false) }
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setError(''); setNote('')
    try {
      const { PDFDocument, degrees } = await import('pdf-lib')
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })
      const total = src.getPageCount()

      // 1. 先按「页面顺序」确定要保留的页（1 基页码序列）
      const kept = order.trim() ? parsePageRange(order, total) : Array.from({ length: total }, (_, i) => i + 1)
      // 2. 去掉「删除页码」里的页
      let finalPages = kept
      if (drop.trim()) {
        const removed = new Set(parsePageRange(drop, total))
        finalPages = kept.filter((p) => !removed.has(p))
      }
      if (finalPages.length === 0) throw new Error('处理结果是空文档，请检查页码范围')

      const out = await PDFDocument.create()
      const copied = await out.copyPages(src, finalPages.map((p) => p - 1))
      const angle = Number(rotate)
      copied.forEach((page) => {
        if (angle) {
          const current = page.getRotation().angle
          page.setRotation(degrees((current + angle) % 360))
        }
        out.addPage(page)
      })

      const bytes = await out.save()
      downloadBlob(bytesToBlob(bytes, 'application/pdf'), (file.name || 'document').replace(/\.pdf$/i, '') + '-edited.pdf')
      setNote(`原 ${total} 页 → 输出 ${finalPages.length} 页${angle ? `，已旋转 ${angle}°` : ''}`)
      toast('已生成新 PDF', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败，文件可能已加密')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="在浏览器本地重排、旋转或删除 PDF 页面，输出新的 PDF 副本，原文件不改动">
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

      <Panel title="页面处理">
        <div className="grid2">
          <Field label="页面顺序" hint="留空＝原顺序；写 3,1-2 表示先第 3 页，再第 1、2 页">
            <Input value={order} onChange={setOrder} placeholder={pageCount ? `1-${pageCount}` : '1-3,5'} />
          </Field>
          <Field label="删除页码" hint="这些页会被移除，例如 2,7-9">
            <Input value={drop} onChange={setDrop} placeholder="留空不删除" />
          </Field>
          <Field label="统一旋转">
            <Select
              value={rotate}
              onChange={setRotate}
              options={[
                { value: '0', label: '不旋转' }, { value: '90', label: '顺时针 90°' },
                { value: '180', label: '旋转 180°' }, { value: '270', label: '顺时针 270°' },
              ]}
              ariaLabel="统一旋转"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '处理中…' : '生成并下载 PDF'}</Button>
          {pageCount > 0 && <span className="chip">共 {pageCount} 页</span>}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        {note && <p className="faint" style={{ marginTop: 10 }}>{note}</p>}
      </Panel>
    </ToolLayout>
  )
}
