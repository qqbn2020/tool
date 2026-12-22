import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob, bytesToBlob } from '../../shared/lib/file-crypto'

interface Item { file: File; w: number; h: number; url: string }

const A4 = { w: 595.28, h: 841.89 }

export default function ImageToPdfTool() {
  const [items, setItems] = useState<Item[]>([])
  const [pageMode, setPageMode] = useState<'a4' | 'fit'>('a4')
  const [fit, setFit] = useState<'contain' | 'cover'>('contain')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const toast = useToast()

  const add = async (picked: File[]) => {
    setError(''); setNote('')
    const added: Item[] = []
    for (const f of picked) {
      if (!f.type.startsWith('image/')) continue
      const url = URL.createObjectURL(f)
      const dims = await new Promise<{ w: number; h: number } | null>((resolve) => {
        const img = new Image()
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
        img.onerror = () => resolve(null)
        img.src = url
      })
      if (!dims) { URL.revokeObjectURL(url); continue }
      added.push({ file: f, ...dims, url })
    }
    if (added.length === 0) { setError('没有可用的图片文件'); return }
    setItems((prev) => [...prev, ...added])
    toast(`已添加 ${added.length} 张图片`, 'success')
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return
    setItems((prev) => {
      const next = [...prev]
      const [it] = next.splice(from, 1)
      next.splice(to, 0, it)
      return next
    })
  }

  const run = async () => {
    if (items.length === 0) return
    setBusy(true); setError(''); setNote('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.create()
      for (const it of items) {
        const bytes = new Uint8Array(await it.file.arrayBuffer())
        const img = /png$/i.test(it.file.type) || /\.png$/i.test(it.file.name)
          ? await doc.embedPng(bytes)
          : await doc.embedJpg(bytes)
        if (pageMode === 'fit') {
          const page = doc.addPage([img.width, img.height])
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height })
        } else {
          const page = doc.addPage([A4.w, A4.h])
          const ratio = fit === 'contain'
            ? Math.min(A4.w / img.width, A4.h / img.height)
            : Math.max(A4.w / img.width, A4.h / img.height)
          const w = img.width * ratio
          const h = img.height * ratio
          page.drawImage(img, { x: (A4.w - w) / 2, y: (A4.h - h) / 2, width: w, height: h })
        }
      }
      const out = await doc.save()
      downloadBlob(bytesToBlob(out, 'application/pdf'), 'images.pdf')
      setNote(`已生成 ${items.length} 页 PDF`)
      toast('PDF 已生成', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请确认图片格式为 JPG / PNG')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="把多张图片按顺序合成一个 PDF，适合扫描件、截图、证件照整理。所有处理都在浏览器本地完成">
      <Panel title="选择图片" action={<span className="chip">{items.length} 张</span>}>
        <FilePicker
          accept="image/*"
          multiple
          iconName="image"
          label="选择图片，支持多选"
          onFiles={(files) => { void add(files) }}
          busy={busy}
        />
        {items.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {items.map((it, index) => (
              <div
                key={`${it.file.name}-${index}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-2)', marginBottom: 6,
                }}
              >
                <img src={it.url} alt={it.file.name} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={it.file.name}>
                  {index + 1}. {it.file.name}
                </span>
                <span className="faint" style={{ fontSize: 12 }}>{it.w}×{it.h} · {formatFileSize(it.file.size)}</span>
                <Button variant="ghost" onClick={() => move(index, index - 1)} disabled={index === 0}>上移</Button>
                <Button variant="ghost" onClick={() => move(index, index + 1)} disabled={index === items.length - 1}>下移</Button>
                <Button variant="ghost" onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}>移除</Button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="页面设置">
        <div className="grid2">
          <Field label="纸张">
            <Select
              value={pageMode}
              onChange={(v) => setPageMode(v as 'a4' | 'fit')}
              options={[{ value: 'a4', label: 'A4 版式' }, { value: 'fit', label: '与图片同尺寸' }]}
              ariaLabel="纸张"
            />
          </Field>
          <Field label="A4 内的填充方式">
            <Select
              value={fit}
              onChange={(v) => setFit(v as 'contain' | 'cover')}
              options={[{ value: 'contain', label: '完整显示（留白）' }, { value: 'cover', label: '铺满裁切' }]}
              ariaLabel="填充方式"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={items.length === 0 || busy}>{busy ? '生成中…' : '生成并下载 PDF'}</Button>
          {items.length > 0 && <Button variant="ghost" onClick={() => setItems([])} disabled={busy}>清空</Button>}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        {note && <p className="faint" style={{ marginTop: 10 }}>{note}</p>}
      </Panel>
    </ToolLayout>
  )
}
