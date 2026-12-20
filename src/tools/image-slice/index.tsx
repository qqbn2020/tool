import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'

interface Tile {
  index: number
  url: string
  size: number
  width: number
  height: number
}

export default function ImageSliceTool() {
  const [name, setName] = useState('')
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [rows, setRows] = useState('3')
  const [cols, setCols] = useState('3')
  const [gap, setGap] = useState('0')
  const [format, setFormat] = useState('png')
  const [tiles, setTiles] = useState<Tile[]>([])
  const [busy, setBusy] = useState(false)
  const objectUrls = useRef<string[]>([])

  const clearUrls = () => {
    objectUrls.current.forEach(url => URL.revokeObjectURL(url))
    objectUrls.current = []
  }

  useEffect(() => () => clearUrls(), [])

  const loadFile = (file: File) => {
    clearUrls()
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setName(file.name.replace(/\.[^.]+$/, ''))
      setTiles([])
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      setImage(null)
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  const slice = async () => {
    if (!image) return
    setBusy(true)
    clearUrls()
    const rowCount = Math.max(1, Math.min(5, Number(rows) || 3))
    const colCount = Math.max(1, Math.min(5, Number(cols) || 3))
    const gapPx = Math.max(0, Math.min(40, Number(gap) || 0))
    const tileW = Math.floor((image.naturalWidth - gapPx * (colCount - 1)) / colCount)
    const tileH = Math.floor((image.naturalHeight - gapPx * (rowCount - 1)) / rowCount)
    const next: Tile[] = []
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < colCount; col++) {
        const canvas = document.createElement('canvas')
        canvas.width = tileW
        canvas.height = tileH
        const ctx = canvas.getContext('2d')
        if (!ctx) continue
        const sx = col * (tileW + gapPx)
        const sy = row * (tileH + gapPx)
        ctx.drawImage(image, sx, sy, tileW, tileH, 0, 0, tileW, tileH)
        const mime = format === 'jpg' ? 'image/jpeg' : 'image/png'
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, mime, 0.92))
        if (!blob) continue
        const url = URL.createObjectURL(blob)
        objectUrls.current.push(url)
        next.push({ index: row * colCount + col + 1, url, size: blob.size, width: tileW, height: tileH })
      }
    }
    setTiles(next)
    setBusy(false)
  }

  const download = (tile: Tile) => {
    const link = document.createElement('a')
    link.href = tile.url
    link.download = `${name || 'slice'}-${tile.index}.${format === 'jpg' ? 'jpg' : 'png'}`
    link.click()
  }

  const downloadAll = async () => {
    for (const tile of tiles) {
      download(tile)
      await new Promise(resolve => window.setTimeout(resolve, 250))
    }
  }

  return (
    <ToolLayout
      title="图片切片（九宫格）"
      description="一张大图切成九块发朋友圈，或切 2×2 做四格排版，全部在本地用 canvas 完成"
    >
      <Panel title="选择图片">
        <input
          type="file"
          accept="image/*"
          onChange={event => {
            const file = event.target.files?.[0]
            if (file) loadFile(file)
          }}
          style={{ marginBottom: 8 }}
        />
        {image && (
          <div className="faint" style={{ fontSize: 13 }}>
            {name} · 原图 {image.naturalWidth}×{image.naturalHeight}
          </div>
        )}
      </Panel>

      <Panel title="切片设置">
        <div className="grid2">
          <Field label="行数">
            <Select
              value={rows}
              onChange={setRows}
              options={[1, 2, 3, 4, 5].map(value => ({ value: String(value), label: `${value} 行` }))}
            />
          </Field>
          <Field label="列数">
            <Select
              value={cols}
              onChange={setCols}
              options={[1, 2, 3, 4, 5].map(value => ({ value: String(value), label: `${value} 列` }))}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="块间留白 (px)" hint="发九宫格建议留 2–6px，避免拼接后错位">
            <Input value={gap} onChange={setGap} type="number" min={0} max={40} />
          </Field>
          <Field label="输出格式">
            <Select
              value={format}
              onChange={setFormat}
              options={[
                { value: 'png', label: 'PNG（无损）' },
                { value: 'jpg', label: 'JPEG（体积小）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <Button onClick={slice} disabled={!image || busy}>
            {busy ? '切片中…' : '开始切片'}
          </Button>
          <Button variant="ghost" onClick={downloadAll} disabled={tiles.length === 0}>
            依次下载全部
          </Button>
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          浏览器会拦截连续自动下载，点「依次下载全部」后可能需要在地址栏右侧允许「下载多个文件」。
        </div>
      </Panel>

      <Panel title="切片结果" action={<span className="chip">{tiles.length} 块</span>}>
        {tiles.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>选好图片与行列数后点「开始切片」</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
            {tiles.map(tile => (
              <div key={tile.index} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 8, background: 'var(--surface-2)' }}>
                <img src={tile.url} alt={`切片 ${tile.index}`} style={{ width: '100%', display: 'block', borderRadius: 4 }} />
                <div className="faint" style={{ fontSize: 11, marginTop: 6 }}>
                  #{tile.index} · {tile.width}×{tile.height} · {(tile.size / 1024).toFixed(0)} KB
                </div>
                <Button variant="ghost" onClick={() => download(tile)} style={{ marginTop: 6, width: '100%' }}>
                  下载
                </Button>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>切片尺寸按「(原图边长 − 留白 × 间隔数) ÷ 份数」向下取整，保证每块一样大、拼接不错位。</li>
          <li>发朋友圈九宫格顺序是「先左后右、先上后下」，按 #1 → #9 上传即可。</li>
          <li>JPEG 不支持透明，原图有透明区域会变成黑色，需要透明请选 PNG。</li>
          <li>所有计算在浏览器本地完成，图片不会上传到任何服务器。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
