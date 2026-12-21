import { useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { icon } from '../../shared/lib/icons'
import { downloadBlob, bytesToBlob } from '../../shared/lib/file-crypto'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

type Mode = 'merge' | 'split'

interface Loaded {
  file: File
  bytes: ArrayBuffer
}

export default function PdfMergeSplitTool() {
  const [mode, setMode] = useState<Mode>('merge')
  const [files, setFiles] = useState<Loaded[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pageRange, setPageRange] = useState('1')
  const [sourceIndex, setSourceIndex] = useState(0)
  const toast = useToast()
  const dragIndex = useRef<number | null>(null)

  const loadFiles = async (picked: File[]) => {
    setError('')
    try {
      const loaded: Loaded[] = []
      for (const file of picked) {
        if (!file.name.toLowerCase().endsWith('.pdf')) {
          throw new Error(`${file.name} 不是 PDF 文件`)
        }
        loaded.push({ file, bytes: await file.arrayBuffer() })
      }
      setFiles((prev) => [...prev, ...loaded])
      toast(`已载入 ${loaded.length} 个 PDF`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '读取文件失败')
    }
  }

  const remove = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
    if (sourceIndex >= files.length - 1) setSourceIndex(0)
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return
    setFiles((prev) => {
      const next = [...prev]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
  }

  const parsePages = (input: string, total: number): number[] => {
    const pages = new Set<number>()
    for (const part of input.split(/[,，]/)) {
      const segment = part.trim()
      if (!segment) continue
      const range = segment.match(/^(\d+)\s*[-~]\s*(\d+)$/)
      if (range) {
        const start = Number(range[1])
        const end = Number(range[2])
        if (start < 1 || end > total || start > end) throw new Error(`页码范围 ${segment} 超出 1–${total}`)
        for (let p = start; p <= end; p++) pages.add(p - 1)
      } else {
        const n = Number(segment)
        if (!Number.isInteger(n) || n < 1 || n > total) throw new Error(`页码 ${segment} 超出 1–${total}`)
        pages.add(n - 1)
      }
    }
    if (pages.size === 0) throw new Error('请填写要导出的页码')
    return [...pages].sort((a, b) => a - b)
  }

  const run = async () => {
    if (files.length === 0) {
      setError('请先选择 PDF 文件')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      if (mode === 'merge') {
        const merged = await PDFDocument.create()
        for (const item of files) {
          const src = await PDFDocument.load(item.bytes)
          const copied = await merged.copyPages(src, src.getPageIndices())
          copied.forEach((page) => merged.addPage(page))
        }
        const bytes = await merged.save()
        downloadBlob(bytesToBlob(bytes, 'application/pdf'), 'merged.pdf')
        toast(`已合并 ${files.length} 个 PDF`, 'success')
      } else {
        const src = await PDFDocument.load(files[sourceIndex].bytes)
        const indices = parsePages(pageRange, src.getPageCount())
        const out = await PDFDocument.create()
        const copied = await out.copyPages(src, indices)
        copied.forEach((page) => out.addPage(page))
        const bytes = await out.save()
        downloadBlob(bytesToBlob(bytes, 'application/pdf'), 'split.pdf')
        toast(`已导出 ${indices.length} 页`, 'success')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败，文件可能已加密或损坏')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title="PDF 合并与拆分" description="在浏览器本地合并多个 PDF，或按页码拆分导出。文件不会上传到服务器，加密 PDF 暂不支持">
      <Panel title="处理模式">
        <Segmented
          value={mode}
          onChange={(v) => { setMode(v); setError('') }}
          options={[{ value: 'merge', label: '合并多个 PDF' }, { value: 'split', label: '拆分 / 提取页面' }]}
        />
      </Panel>

      <Panel title="选择 PDF 文件" action={<span className="chip">{files.length} 个</span>}>
        <FilePicker
          accept="application/pdf,.pdf"
          multiple
          onFiles={(picked) => { void loadFiles(picked) }}
          label="点击选择 PDF，支持多选"
          iconName="file"
          busy={busy}
        />
        {files.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {files.map((item, index) => (
              <div
                key={`${item.file.name}-${index}`}
                draggable
                onDragStart={() => { dragIndex.current = index }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragIndex.current !== null) move(dragIndex.current, index)
                  dragIndex.current = null
                }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-2)', marginBottom: 6, cursor: 'grab',
                }}
              >
                <FontAwesomeIcon icon={icon('grip')} className="faint" />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.file.name}>
                  {mode === 'split' && (
                    <button
                      type="button"
                      onClick={() => setSourceIndex(index)}
                      className={index === sourceIndex ? 'chip' : 'faint'}
                      style={{ marginRight: 8, border: 'none', background: index === sourceIndex ? undefined : 'transparent', cursor: 'pointer' }}
                    >
                      {index === sourceIndex ? '当前' : '选为源'}
                    </button>
                  )}
                  {item.file.name}
                </span>
                <span className="faint" style={{ fontSize: 12 }}>{formatFileSize(item.file.size)}</span>
                <Button variant="ghost" onClick={() => remove(index)} disabled={busy}>移除</Button>
              </div>
            ))}
            <p className="faint" style={{ fontSize: 12, margin: '6px 0 0' }}>拖拽条目可调整合并顺序</p>
          </div>
        )}
      </Panel>

      {mode === 'split' && files.length > 0 && (
        <Panel title="拆分设置">
          <Field label="页码范围" hint="例如 1,3,5-8；从 1 开始计数">
            <Input value={pageRange} onChange={setPageRange} placeholder="1-3,5" />
          </Field>
        </Panel>
      )}

      <Panel title="执行">
        <Button onClick={() => void run()} disabled={busy || files.length === 0}>
          {busy ? '处理中…' : mode === 'merge' ? '合并并下载 PDF' : '拆分并下载 PDF'}
        </Button>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>
    </ToolLayout>
  )
}
