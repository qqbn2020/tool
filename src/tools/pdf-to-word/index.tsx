import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { openPdf, renderPage } from '../../shared/runtime/pdfjs'
import { parsePageRange } from '../../shared/runtime/pageRange'

const TWIP_PER_PT = 20
const PX_PER_PT = 96 / 72

const MAX_PAGES_IMAGE = 80
const MAX_PAGES_TEXT = 300

type Mode = 'fidelity' | 'editable'

interface TextItem {
  str: string
  x: number
  y: number
  size: number
  fontName: string
}

interface Line {
  y: number
  size: number
  text: string
  fontName: string
}

const canvasToBytes = async (canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> => {
  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((value) => resolve(value), 'image/jpeg', quality)
    } catch {
      resolve(null)
    }
  })
  if (!blob) throw new Error('页面图像编码失败')
  return new Uint8Array(await blob.arrayBuffer())
}

/** 把一页的 textContent items 重组成行 */
const buildLines = (items: TextItem[]): Line[] => {
  if (!items.length) return []
  const sorted = [...items].sort((a, b) => (Math.abs(a.y - b.y) > 2 ? b.y - a.y : a.x - b.x))
  const lines: Array<Line & { endX: number }> = []
  sorted.forEach((item) => {
    const tolerance = Math.max(2, item.size * 0.5)
    const last = lines[lines.length - 1]
    if (last && Math.abs(last.y - item.y) <= tolerance) {
      const gap = item.x - last.endX
      last.text += gap > item.size * 0.28 ? ` ${item.str}` : item.str
      last.size = Math.max(last.size, item.size)
      if (!last.fontName) last.fontName = item.fontName
      last.endX = item.x + item.str.length * item.size * 0.5
    } else {
      lines.push({
        y: item.y,
        size: item.size,
        text: item.str,
        fontName: item.fontName,
        endX: item.x + item.str.length * item.size * 0.5,
      })
    }
  })
  return lines.filter((line) => line.text.trim().length > 0).map(({ y, size, text, fontName }) => ({ y, size, text, fontName }))
}

export default function PdfToWordTool() {
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState('')
  const [pageCount, setPageCount] = useState(0)
  const [mode, setMode] = useState<Mode>('fidelity')
  const [scale, setScale] = useState('2')
  const [range, setRange] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [failed, setFailed] = useState<string[]>([])
  const [done, setDone] = useState('')
  const bufRef = useRef<ArrayBuffer | null>(null)
  const toast = useToast()

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setBusy(true)
    setError('')
    setDone('')
    setFailed([])
    setProgress('正在解析 PDF…')
    try {
      if (picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
        throw new Error('请选择 PDF 文件')
      }
      const bytes = await picked.arrayBuffer()
      const { doc, pageCount: total } = await openPdf(bytes)
      try {
        doc.destroy?.()
      } catch {
        /* 忽略销毁失败 */
      }
      bufRef.current = bytes
      setFile(picked)
      setPageCount(total)
      setMeta(`${total} 页 · ${formatFileSize(picked.size)}`)
      setRange(total > 30 ? `1-${Math.min(total, 30)}` : '')
      toast(`已读取 ${total} 页`, 'success')
    } catch (err) {
      bufRef.current = null
      setPageCount(0)
      setError(err instanceof Error ? err.message : 'PDF 打开失败（可能是加密或损坏文件）')
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  const convert = async () => {
    if (!bufRef.current) {
      setError('请先选择 PDF')
      return
    }
    setBusy(true)
    setError('')
    setFailed([])
    setDone('')
    const failures: string[] = []
    try {
      const pages = parsePageRange(range, pageCount)
      const limit = mode === 'fidelity' ? MAX_PAGES_IMAGE : MAX_PAGES_TEXT
      if (pages.length > limit) {
        throw new Error(
          mode === 'fidelity'
            ? `保真模式一次最多 ${MAX_PAGES_IMAGE} 页（每页都要转成图片），请用页码范围分批转换`
            : `可编辑模式一次最多 ${MAX_PAGES_TEXT} 页，请缩小范围`,
        )
      }
      const { Document, Paragraph, TextRun, ImageRun, HeadingLevel, PageBreak } = await import('docx')
      const { doc } = await openPdf(bufRef.current)

      if (mode === 'fidelity') {
        const quality = Number(scale) >= 3 ? 0.82 : 0.88
        const sections: any[] = []
        for (let index = 0; index < pages.length; index++) {
          const pageNumber = pages[index]
          setProgress(`正在渲染第 ${pageNumber} 页（${index + 1}/${pages.length}）…`)
          try {
            const base = await doc.getPage(pageNumber)
            const viewport = base.getViewport({ scale: 1 })
            const canvas = await renderPage(doc, pageNumber, Number(scale))
            if (canvas.width * canvas.height > 32_000_000) throw new Error('页面尺寸过大，请降低清晰度')
            const data = await canvasToBytes(canvas, quality)
            const widthPx = Math.round(viewport.width * PX_PER_PT)
            const heightPx = Math.round(viewport.height * PX_PER_PT)
            sections.push({
              properties: {
                page: {
                  size: {
                    width: Math.round(viewport.width * TWIP_PER_PT),
                    height: Math.round(viewport.height * TWIP_PER_PT),
                  },
                  margin: { top: 0, right: 0, bottom: 0, left: 0 },
                },
              },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0 },
                  children: [
                    new ImageRun({
                      type: 'jpg',
                      data,
                      transformation: { width: widthPx, height: heightPx },
                    }),
                  ],
                }),
              ],
            })
          } catch (err) {
            failures.push(`第 ${pageNumber} 页：${err instanceof Error ? err.message : '渲染失败'}`)
          }
        }
        setProgress('正在打包 docx…')
        if (!sections.length) throw new Error('所有页面都转换失败，请检查 PDF 是否为扫描件或加密文件')
        const output = new Document({ sections })
        const blob = await PackerToBlob(output)
        downloadBlob(blob, `${baseName(file?.name)}-保真版.docx`)
      } else {
        const linesPerPage: Line[][] = []
        for (let index = 0; index < pages.length; index++) {
          const pageNumber = pages[index]
          setProgress(`正在提取第 ${pageNumber} 页文字（${index + 1}/${pages.length}）…`)
          try {
            const page = await doc.getPage(pageNumber)
            const content = await page.getTextContent()
            const items: TextItem[] = []
            ;(content.items as any[]).forEach((item) => {
              if (typeof item.str !== 'string' || !item.str.trim()) return
              const transform = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0]
              const size = Math.hypot(transform[2] ?? 0, transform[3] ?? 0) || item.height || 12
              items.push({
                str: item.str,
                x: transform[4] ?? 0,
                y: transform[5] ?? 0,
                size,
                fontName: item.fontName ?? '',
              })
            })
            linesPerPage.push(buildLines(items))
          } catch (err) {
            failures.push(`第 ${pageNumber} 页：${err instanceof Error ? err.message : '文字提取失败'}`)
            linesPerPage.push([])
          }
        }

        const allLines = linesPerPage.flat()
        if (!allLines.length) {
          throw new Error('没有提取到任何文字，这份 PDF 可能是扫描件，请切换到「保真模式」')
        }
        const sizes = allLines.map((line) => line.size).sort((a, b) => a - b)
        const medianSize = sizes[Math.floor(sizes.length / 2)] || 12

        const children: any[] = []
        linesPerPage.forEach((lines, pageIndex) => {
          if (pageIndex > 0) {
            children.push(new Paragraph({ children: [new PageBreak()] }))
          }
          let previous: Line | null = null
          lines.forEach((line) => {
            const ratio = line.size / medianSize
            const isHeading = ratio >= 1.25 && line.text.trim().length <= 140
            const fontHalfPoints = Math.max(10, Math.min(96, Math.round(line.size * 2)))
            const spacingAfter = previous ? Math.min(240, Math.max(0, Math.round((previous.y - line.y - line.size) * 0.6))) : 60
            children.push(
              new Paragraph({
                heading: isHeading ? (ratio >= 1.6 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2) : undefined,
                spacing: { after: isHeading ? 120 : spacingAfter },
                children: [
                  new TextRun({
                    text: line.text,
                    size: isHeading ? Math.max(fontHalfPoints, Math.round(medianSize * 2 * 1.3)) : fontHalfPoints,
                    bold: isHeading || /bold|black|heavy|semibold/i.test(line.fontName),
                  }),
                ],
              }),
            )
            previous = line
          })
        })

        setProgress('正在打包 docx…')
        const output = new Document({
          sections: [
            {
              properties: {},
              children,
            },
          ],
        })
        const blob = await PackerToBlob(output)
        downloadBlob(blob, `${baseName(file?.name)}-可编辑版.docx`)
      }

      setDone(
        `转换完成：${pages.length - failures.length} 页成功${failures.length ? `，${failures.length} 页失败` : ''}。${
          mode === 'fidelity' ? '保真模式每页是图片，文字不可编辑但版式与原文件一致。' : '可编辑模式的段落顺序与字号已还原，复杂排版（分栏、表格、图注）可能有偏差。'
        }`,
      )
      toast('已生成 Word 文件', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败')
    } finally {
      if (failures.length) setFailed(failures.slice(0, 12))
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <ToolLayout title="PDF 转 Word（保真 / 可编辑）" description="全程本地转换：保真模式逐页转高清图嵌入 Word，可编辑模式还原段落与标题层级">
      <Panel title="选择 PDF">
        <FilePicker
          accept="application/pdf,.pdf"
          iconName="file"
          label="选择 PDF 文件"
          fileName={file?.name}
          fileMeta={meta || undefined}
          busy={busy}
          onFiles={(files) => void load(files)}
        />
      </Panel>

      <Panel title="转换设置">
        <div className="grid2">
          <Field label="转换模式">
            <Select
              value={mode}
              onChange={(value) => setMode(value as Mode)}
              options={[
                { value: 'fidelity', label: '保真：逐页转图，版式一模一样' },
                { value: 'editable', label: '可编辑：还原段落文字，可继续编辑' },
              ]}
            />
          </Field>
          {mode === 'fidelity' ? (
            <Field label="清晰度" hint="越高越清楚，文件也越大">
              <Select
                value={scale}
                onChange={setScale}
                options={[
                  { value: '1.5', label: '标准 1.5×（约 110 DPI）' },
                  { value: '2', label: '清晰 2×（约 150 DPI）' },
                  { value: '3', label: '高清 3×（约 225 DPI，体积大）' },
                ]}
              />
            </Field>
          ) : (
            <Field label="提示" hint="纯扫描件没有文字层，请改用保真模式">
              <div className="faint" style={{ fontSize: 13 }}>按行重组文字，字号明显大于正文的行会识别为标题</div>
            </Field>
          )}
          <Field label="页码范围" hint={pageCount ? `共 ${pageCount} 页，留空表示全部` : '例如 1-5,8'}>
            <Input value={range} onChange={setRange} placeholder="1-5,8（留空=全部）" />
          </Field>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <Button onClick={() => void convert()} disabled={!pageCount || busy}>
            {busy ? '转换中…' : '开始转换'}
          </Button>
          {progress && <span className="faint" style={{ fontSize: 12 }}>{progress}</span>}
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {done && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--success, #15803d)' }}>{done}</div>}
        {failed.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {failed.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>保真模式是把每页渲染成图片放进 Word：版式、表格、图片、印章都原样保留，但里面的文字不能选中编辑。</li>
          <li>可编辑模式读取 PDF 的文字层，按坐标还原换行与段落；分栏、表格、公式、图注位置会有偏差，这是文字流重建的固有限制。</li>
          <li>纯扫描件没有文字层，只能走保真模式；想提取文字请用 OCR 相关工具。</li>
          <li>加密 PDF（需要密码）无法打开，会直接报错。</li>
          <li>保真模式单次上限 80 页、可编辑模式 300 页，超出请用页码范围分批。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

function baseName(name?: string) {
  return (name ?? 'document').replace(/\.pdf$/i, '') || 'document'
}

async function PackerToBlob(doc: unknown): Promise<Blob> {
  const { Packer } = await import('docx')
  return Packer.toBlob(doc as any)
}
