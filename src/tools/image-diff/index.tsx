import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { downloadBlob } from '../../shared/lib/file-crypto'

interface Bitmap {
  data: ImageData
  width: number
  height: number
}

interface DiffStats {
  changed: number
  total: number
  ratio: number
  meanDiff: number
  maxDiff: number
  boxes: { x: number; y: number; w: number; h: number; ratio: number }[]
  width: number
  height: number
  note: string
}

const MAX_SIDE = 1400

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片解码失败，换一张试试'))
    }
    image.src = url
  })

const toBitmap = (image: HTMLImageElement): Bitmap => {
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('当前浏览器不支持 Canvas 2D')
  ctx.drawImage(image, 0, 0, width, height)
  return { data: ctx.getImageData(0, 0, width, height), width, height }
}

export default function ImageDiffTool() {
  const [threshold, setThreshold] = useState(24)
  const [stats, setStats] = useState<DiffStats | null>(null)
  const [hint, setHint] = useState('分别选两张图，尺寸不同会按重叠区域比较')
  const [names, setNames] = useState<[string, string]>(['', ''])
  const aRef = useRef<Bitmap | null>(null)
  const bRef = useRef<Bitmap | null>(null)
  const diffRef = useRef<ImageData | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const toast = useToast()

  const compare = (limit: number) => {
    const a = aRef.current
    const b = bRef.current
    const canvas = canvasRef.current
    if (!a || !b || !canvas) {
      setHint('两张图都选好才能对比')
      return
    }

    const width = Math.min(a.width, b.width)
    const height = Math.min(a.height, b.height)
    const out = new ImageData(width, height)
    const gridX = 16
    const gridY = 12
    const cellW = Math.ceil(width / gridX)
    const cellH = Math.ceil(height / gridY)
    const cellCounts = new Array(gridX * gridY).fill(0) as number[]
    const cellTotals = new Array(gridX * gridY).fill(0) as number[]

    let changed = 0
    let sum = 0
    let max = 0

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = (y * width + x) * 4
        const aIndex = (y * a.width + x) * 4
        const bIndex = (y * b.width + x) * 4
        const dr = Math.abs((a.data.data[aIndex] as number) - (b.data.data[bIndex] as number))
        const dg = Math.abs((a.data.data[aIndex + 1] as number) - (b.data.data[bIndex + 1] as number))
        const db = Math.abs((a.data.data[aIndex + 2] as number) - (b.data.data[bIndex + 2] as number))
        const diff = Math.max(dr, dg, db)
        sum += diff
        if (diff > max) max = diff

        const cell = Math.floor(y / cellH) * gridX + Math.floor(x / cellW)
        cellTotals[cell] = (cellTotals[cell] ?? 0) + 1

        const baseR = a.data.data[aIndex] as number
        const baseG = a.data.data[aIndex + 1] as number
        const baseB = a.data.data[aIndex + 2] as number
        if (diff > limit) {
          changed += 1
          cellCounts[cell] = (cellCounts[cell] ?? 0) + 1
          out.data[index] = 255
          out.data[index + 1] = 60
          out.data[index + 2] = 60
        } else {
          const gray = (baseR * 0.299 + baseG * 0.587 + baseB * 0.114) * 0.75 + 40
          out.data[index] = gray
          out.data[index + 1] = gray
          out.data[index + 2] = gray
        }
        out.data[index + 3] = 255
      }
    }

    const total = width * height
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.putImageData(out, 0, 0)
    diffRef.current = out

    const boxes = cellCounts
      .map((count, cell) => {
        const cx = cell % gridX
        const cy = Math.floor(cell / gridX)
        return {
          x: cx * cellW,
          y: cy * cellH,
          w: Math.min(cellW, width - cx * cellW),
          h: Math.min(cellH, height - cy * cellH),
          ratio: count / Math.max(1, cellTotals[cell] ?? 1),
        }
      })
      .filter((box) => box.ratio > 0.01)
      .sort((left, right) => right.ratio - left.ratio)
      .slice(0, 6)

    const note = a.width === b.width && a.height === b.height ? '尺寸一致' : '尺寸不同，仅比较左上角重叠区域 ' + width + '×' + height
    setStats({ changed, total, ratio: changed / Math.max(1, total), meanDiff: sum / Math.max(1, total), maxDiff: max, boxes, width, height, note })
    setHint(changed === 0 ? '在阈值 ' + limit + ' 内没有检测到差异' : '检出 ' + changed.toLocaleString() + ' 个差异像素')
  }

  const pick = async (slot: 0 | 1, file: File | null) => {
    if (!file) return
    try {
      const image = await loadImage(file)
      const bitmap = toBitmap(image)
      if (slot === 0) aRef.current = bitmap
      else bRef.current = bitmap
      setNames((current) => (slot === 0 ? [file.name, current[1]] : [current[0], file.name]))
      compare(threshold)
    } catch (err) {
      toast(err instanceof Error ? err.message : '读取失败', 'error')
    }
  }

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas || !diffRef.current) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, '差异对比.png')
    }, 'image/png')
  }

  return (
    <ToolLayout title="图片找不同" description="逐像素比对两张图，差异统一标红，并给出差异热区">
      <Panel title="选择图片">
        <div className="row" style={{ gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>图 A（基准）{names[0] ? '：' + names[0] : ''}</span>
            <input type="file" accept="image/*" onChange={(event) => void pick(0, event.target.files ? event.target.files[0] : null)} aria-label="选择图 A" />
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>图 B（对比）{names[1] ? '：' + names[1] : ''}</span>
            <input type="file" accept="image/*" onChange={(event) => void pick(1, event.target.files ? event.target.files[0] : null)} aria-label="选择图 B" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 190 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>差异阈值 {threshold}</span>
            <Range
              value={threshold}
              onChange={(value) => {
                setThreshold(value)
                compare(value)
              }}
              min={0}
              max={128}
              ariaLabel="差异阈值"
            />
          </div>
          <Button variant="ghost" onClick={() => compare(threshold)}>重新对比</Button>
          <Button onClick={save} disabled={!stats}>导出差异图</Button>
        </div>
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>{hint}</p>
      </Panel>

      {stats && (
        <Panel title="差异统计">
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip" style={{ color: '#fff', background: stats.ratio > 0.01 ? '#dc2626' : '#15803d', border: 'none' }}>
              差异 {(stats.ratio * 100).toFixed(2)}%
            </span>
            <span className="chip">{stats.changed.toLocaleString()} / {stats.total.toLocaleString()} 像素</span>
            <span className="chip">平均差异 {stats.meanDiff.toFixed(1)}</span>
            <span className="chip">最大差异 {stats.maxDiff}</span>
            <span className="chip chip-warn">{stats.note}</span>
          </div>
          {stats.boxes.length > 0 && (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>热区</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>区域内差异占比</th>
                </tr>
              </thead>
              <tbody>
                {stats.boxes.map((box, index) => (
                  <tr key={index} style={{ borderTop: '1px solid var(--line)' }}>
                    <td className="mono" style={{ padding: '6px 8px' }}>
                      x {box.x}–{box.x + box.w}，y {box.y}–{box.y + box.h}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(box.ratio * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      )}

      <Panel title="差异图（红色 = 不同，灰色 = 相同）">
        <canvas ref={canvasRef} width={900} height={600} style={{ width: '100%', height: 'auto', borderRadius: 12, border: '1px solid var(--border)', background: '#0f172a' }} />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>逐像素比较 R/G/B 的最大差值，超过阈值即标红；阈值调高可忽略压缩噪点与轻微色偏。</li>
          <li>图片会等比缩放到最长边 1400px 再比对，超大图不会卡死，但细微差异可能被缩放抹掉。</li>
          <li>两张尺寸不同时只比较左上角重叠区域，不做智能对齐——截图错位会产生大片"假差异"。</li>
          <li>热区按 16×12 网格统计，只是定位提示，不是精确的连通区域分析。</li>
          <li>全部在本地 Canvas 计算，图片不上传；透明像素会按黑底合成后比较。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
