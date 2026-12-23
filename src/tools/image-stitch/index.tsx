import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'

interface Item {
  key: string
  name: string
  url: string
  img: HTMLImageElement
}

const uid = () => Math.random().toString(36).slice(2, 9)

export default function ImageStitchTool() {
  const [items, setItems] = useState<Item[]>([])
  const [direction, setDirection] = useState<'vertical' | 'horizontal'>('vertical')
  const [gap, setGap] = useState(0)
  const [bg, setBg] = useState('#ffffff')
  const [align, setAlign] = useState('center')
  const [width, setWidth] = useState('')
  const [format, setFormat] = useState('image/png')
  const [quality, setQuality] = useState(92)
  const [result, setResult] = useState<{ url: string; bytes: number; w: number; h: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const urlRef = useRef('')

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  const addFiles = (files: File[]) => {
    const loaded: Item[] = []
    let pending = files.length
    files.forEach((file) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        loaded.push({ key: uid(), name: file.name, url, img })
        pending -= 1
        if (pending === 0) {
          setItems((prev) => [...prev, ...loaded.sort((a, b) => files.findIndex((f) => f.name === a.name) - files.findIndex((f) => f.name === b.name))])
          setResult(null)
        }
      }
      img.onerror = () => {
        pending -= 1
        URL.revokeObjectURL(url)
      }
      img.src = url
    })
  }

  const move = (index: number, delta: number) => {
    setItems((prev) => {
      const next = prev.slice()
      const target = index + delta
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
    setResult(null)
  }

  const remove = (index: number) => {
    setItems((prev) => {
      const next = prev.slice()
      const [gone] = next.splice(index, 1)
      if (gone) URL.revokeObjectURL(gone.url)
      return next
    })
    setResult(null)
  }

  const compose = async () => {
    if (items.length === 0) return
    setBusy(true)
    try {
      const target = Number(width) || 0
      const vertical = direction === 'vertical'
      // 统一宽度（纵向）或统一高度（横向）
      let scale = 1
      if (target > 0) {
        const refSize = vertical
          ? Math.max(...items.map((item) => item.img.naturalWidth))
          : Math.max(...items.map((item) => item.img.naturalHeight))
        scale = target / refSize
      }
      const sizes = items.map((item) => ({
        w: Math.max(1, Math.round(item.img.naturalWidth * scale)),
        h: Math.max(1, Math.round(item.img.naturalHeight * scale)),
      }))
      const gapPx = Math.max(0, Math.round(gap))
      const totalW = vertical
        ? Math.max(...sizes.map((size) => size.w)) + gapPx * 2
        : sizes.reduce((sum, size) => sum + size.w, 0) + gapPx * (items.length - 1) + gapPx * 2
      const totalH = vertical
        ? sizes.reduce((sum, size) => sum + size.h, 0) + gapPx * (items.length - 1) + gapPx * 2
        : Math.max(...sizes.map((size) => size.h)) + gapPx * 2

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, totalW)
      canvas.height = Math.max(1, totalH)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      if (format === 'image/jpeg' || bg !== 'transparent') {
        ctx.fillStyle = bg === 'transparent' ? '#ffffff' : bg
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.imageSmoothingQuality = 'high'

      let cursor = gapPx
      items.forEach((item, index) => {
        const size = sizes[index]
        if (vertical) {
          const x = align === 'start' ? gapPx : align === 'end' ? canvas.width - size.w - gapPx : (canvas.width - size.w) / 2
          ctx.drawImage(item.img, x, cursor, size.w, size.h)
          cursor += size.h + gapPx
        } else {
          const y = align === 'start' ? gapPx : align === 'end' ? canvas.height - size.h - gapPx : (canvas.height - size.h) / 2
          ctx.drawImage(item.img, cursor, y, size.w, size.h)
          cursor += size.w + gapPx
        }
      })

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100),
      )
      if (!blob) return
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setResult({ url, bytes: blob.size, w: canvas.width, h: canvas.height })
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!result) return
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'
    const link = document.createElement('a')
    link.href = result.url
    link.download = `stitch-${result.w}x${result.h}.${ext}`
    link.click()
  }

  return (
    <ToolLayout title="长图拼接" description="把多张图按顺序拼成一张长图，适合聊天记录长截图、商品详情长图、步骤图合并">
      <Panel title="选择图片" action={<span className="chip">{items.length} 张</span>}>
        <FilePicker
          accept="image/*"
          multiple
          iconName="image"
          label="选择图片（可多选）"
          hint="可一次选多张，也可分多次追加；顺序按选择顺序排列"
          onFiles={addFiles}
        />
        {items.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {items.map((item, index) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 8,
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  background: 'var(--surface-2)',
                }}
              >
                <span className="chip" style={{ minWidth: 26, justifyContent: 'center' }}>{index + 1}</span>
                <img src={item.url} alt={item.name} style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
                  <div className="faint" style={{ fontSize: 12 }}>{item.img.naturalWidth} × {item.img.naturalHeight}</div>
                </div>
                <div className="row">
                  <Button variant="ghost" onClick={() => move(index, -1)} disabled={index === 0}>上移</Button>
                  <Button variant="ghost" onClick={() => move(index, 1)} disabled={index === items.length - 1}>下移</Button>
                  <Button variant="ghost" onClick={() => remove(index)}>移除</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="拼接设置">
        <div className="grid2">
          <Field label="拼接方向">
            <Select
              value={direction}
              onChange={(value) => {
                setDirection(value as 'vertical' | 'horizontal')
                setResult(null)
              }}
              options={[
                { value: 'vertical', label: '纵向（长截图）' },
                { value: 'horizontal', label: '横向（长条图）' },
              ]}
            />
          </Field>
          <Field label="对齐方式">
            <Select
              value={align}
              onChange={(value) => {
                setAlign(value)
                setResult(null)
              }}
              options={[
                { value: 'start', label: '左对齐 / 顶对齐' },
                { value: 'center', label: '居中' },
                { value: 'end', label: '右对齐 / 底对齐' },
              ]}
            />
          </Field>
          <Field label={`间距 ${gap}px`} hint="图与图之间留白，0 表示紧贴">
            <Range value={gap} onChange={(value) => { setGap(value); setResult(null) }} min={0} max={80} step={1} ariaLabel="间距" />
          </Field>
          <Field label="背景色" hint="填 transparent 表示透明底（仅 PNG 有效）">
            <Input value={bg} onChange={(value) => { setBg(value); setResult(null) }} placeholder="#ffffff" />
          </Field>
          <Field label="统一宽度（px）" hint="纵向拼接时按此宽度等比缩放，留空用原尺寸">
            <Input value={width} onChange={(value) => { setWidth(value); setResult(null) }} type="number" min={1} placeholder="原尺寸" />
          </Field>
          <Field label="输出格式">
            <Select
              value={format}
              onChange={(value) => { setFormat(value); setResult(null) }}
              options={[
                { value: 'image/png', label: 'PNG（支持透明）' },
                { value: 'image/jpeg', label: 'JPG（体积小）' },
                { value: 'image/webp', label: 'WebP' },
              ]}
            />
          </Field>
        </div>
        {format !== 'image/png' && (
          <Field label={`质量 ${quality}%`}>
            <Range value={quality} onChange={(value) => { setQuality(value); setResult(null) }} min={40} max={100} step={1} ariaLabel="质量" />
          </Field>
        )}
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={compose} disabled={items.length === 0 || busy}>
            {busy ? '拼接中…' : '开始拼接'}
          </Button>
          <Button variant="ghost" onClick={download} disabled={!result}>下载</Button>
          <Button
            variant="ghost"
            onClick={() => {
              items.forEach((item) => URL.revokeObjectURL(item.url))
              setItems([])
              setResult(null)
            }}
            disabled={items.length === 0}
          >
            清空
          </Button>
        </div>
      </Panel>

      <Panel
        title="预览"
        action={<span className="chip">{result ? `${result.w} × ${result.h} · ${formatFileSize(result.bytes)}` : '未拼接'}</span>}
      >
        {result ? (
          <div style={{ maxHeight: 560, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)' }}>
            <img src={result.url} alt="拼接结果" style={{ display: 'block', maxWidth: '100%' }} />
          </div>
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>选好图片与参数后点「开始拼接」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>纵向拼接适合手机聊天记录、菜单长图；宽度不同会自动居中，不会裁切。</li>
          <li>统一宽度按最大那张等比缩放，各图比例保持不变。</li>
          <li>图片较多时建议先统一宽度再拼接，成品更整齐。</li>
          <li>全部在本机完成，图片不会上传。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
