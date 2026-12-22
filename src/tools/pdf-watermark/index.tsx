import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob, bytesToBlob } from '../../shared/lib/file-crypto'
import { parsePageRange } from '../../shared/runtime/pageRange'
import { embedCjkFont } from '../../shared/runtime/pdfFont'

export default function PdfWatermarkTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [text, setText] = useState('机密 · ToolHub')
  const [size, setSize] = useState(48)
  const [opacity, setOpacity] = useState(18)
  const [rotate, setRotate] = useState('45')
  const [color, setColor] = useState('#e11d48')
  const [tile, setTile] = useState(true)
  const [range, setRange] = useState('')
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
      setFile(f); setPageCount(doc.getPageCount()); setRange('')
    } catch (err) {
      setError('PDF 读取失败：' + (err instanceof Error ? err.message : String(err)))
      setFile(null)
    } finally { setBusy(false) }
  }

  const run = async () => {
    if (!file) return
    if (!text.trim()) { setError('请填写水印文字'); return }
    setBusy(true); setError(''); setNote('')
    try {
      const { PDFDocument, rgb, degrees } = await import('pdf-lib')
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })
      let font
      try {
        font = await embedCjkFont(doc)
      } catch {
        font = await doc.embedFont('Helvetica')
        setNote('中文字体加载失败，已回退为内置英文字体，中文水印会显示为乱码。')
      }

      const hex = color.replace('#', '')
      const n = parseInt(hex, 16)
      const c = rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
      const alpha = opacity / 100
      const angle = Number(rotate)
      const pages = parsePageRange(range, doc.getPageCount())

      for (const pageNo of pages) {
        const page = doc.getPage(pageNo - 1)
        const { width, height } = page.getSize()
        const tw = font.widthOfTextAtSize(text, size)
        if (tile) {
          const stepX = Math.max(tw * 1.6, 220)
          const stepY = Math.max(size * 3.4, 160)
          for (let y = 40; y < height + stepY; y += stepY) {
            for (let x = -40; x < width + stepX; x += stepX) {
              page.drawText(text, { x, y, size, font, color: c, opacity: alpha, rotate: degrees(angle) })
            }
          }
        } else {
          page.drawText(text, {
            x: Math.max(24, (width - tw) / 2),
            y: height / 2 - size / 3,
            size, font, color: c, opacity: alpha, rotate: degrees(angle),
          })
        }
      }

      const out = await doc.save()
      downloadBlob(bytesToBlob(out, 'application/pdf'), (file.name || 'document').replace(/\.pdf$/i, '') + '-watermark.pdf')
      toast(`已为 ${pages.length} 页添加水印`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加水印失败，文件可能已加密')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="在浏览器本地给 PDF 每页叠加文字水印，支持中文与平铺。原文件不会被修改，生成的副本直接下载">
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

      <Panel title="水印设置">
        <div className="grid2">
          <Field label="水印文字">
            <Input value={text} onChange={setText} placeholder="例如：内部资料，请勿外传" />
          </Field>
          <Field label="字号">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={size} onChange={setSize} min={12} max={140} ariaLabel="字号" />
              <span className="mono faint" style={{ minWidth: 36 }}>{size}</span>
            </div>
          </Field>
          <Field label="透明度（%）">
            <div className="row" style={{ gap: 10, alignItems: 'center' }}>
              <Range value={opacity} onChange={setOpacity} min={5} max={80} ariaLabel="透明度" />
              <span className="mono faint" style={{ minWidth: 36 }}>{opacity}</span>
            </div>
          </Field>
          <Field label="旋转角度">
            <Select
              value={rotate}
              onChange={setRotate}
              options={[{ value: '0', label: '不旋转' }, { value: '45', label: '斜向 45°' }, { value: '-45', label: '反向 -45°' }, { value: '90', label: '竖直 90°' }]}
              ariaLabel="旋转角度"
            />
          </Field>
          <Field label="颜色">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="颜色" />
          </Field>
          <Field label="平铺">
            <label className="row" style={{ gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={tile} onChange={(e) => setTile(e.target.checked)} />
              <span className="faint">{tile ? '整页重复平铺' : '只在页面中央放一次'}</span>
            </label>
          </Field>
          <Field label="页码范围" hint="留空表示全部页">
            <Input value={range} onChange={setRange} placeholder={pageCount ? `1-${pageCount}` : '全部'} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!file || busy}>{busy ? '处理中…' : '添加水印并下载'}</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
        {note && <p className="faint" style={{ marginTop: 10 }}>{note}</p>}
      </Panel>
    </ToolLayout>
  )
}
