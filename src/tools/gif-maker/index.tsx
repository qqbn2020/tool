import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Select } from '../../shared/components/Controls'
import FilePicker from '../../shared/components/FilePicker'
import { formatFileSize } from '../../shared/lib/file-size'
import { drawToFrame, encodeGif, type GifFrame } from './gif'

interface Item {
  key: string
  name: string
  url: string
  img: HTMLImageElement
}

const uid = () => Math.random().toString(36).slice(2, 9)

export default function GifMakerTool() {
  const [items, setItems] = useState<Item[]>([])
  const [width, setWidth] = useState('480')
  const [delay, setDelay] = useState(120)
  const [loop, setLoop] = useState('0')
  const [colors, setColors] = useState('128')
  const [dither, setDither] = useState(false)
  const [fit, setFit] = useState('cover')
  const [bg, setBg] = useState('#ffffff')
  const [result, setResult] = useState<{ url: string; bytes: number; w: number; h: number; frames: number } | null>(null)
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
          setItems((prev) => [...prev, ...loaded])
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

  const build = async () => {
    if (items.length === 0) return
    setBusy(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 20))
      const targetW = Math.max(16, Math.min(1600, Number(width) || 480))
      const first = items[0].img
      const targetH = Math.max(16, Math.round((targetW * first.naturalHeight) / first.naturalWidth))
      const frames: GifFrame[] = items.map((item) =>
        drawToFrame(item.img, item.img.naturalWidth, item.img.naturalHeight, targetW, targetH, fit === 'contain' ? 'contain' : 'cover'),
      )
      if (bg !== '#ffffff') {
        // 自定义底色：把透明像素替换为底色交给 contain 留白场景使用
        const [r, g, b] = hexToRgb(bg)
        frames.forEach((frame) => {
          const data = frame.data
          for (let p = 0; p < data.length; p += 4) {
            if (data[p + 3] < 255 || (data[p] === 255 && data[p + 1] === 255 && data[p + 2] === 255)) {
              data[p] = r
              data[p + 1] = g
              data[p + 2] = b
              data[p + 3] = 255
            }
          }
        })
      }
      const bytes = encodeGif(targetW, targetH, frames, {
        delayMs: delay,
        loop: Math.max(0, Number(loop) || 0),
        maxColors: Math.max(8, Math.min(256, Number(colors) || 128)),
        dither,
      })
      const blob = new Blob([bytes.slice().buffer], { type: 'image/gif' })
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setResult({ url, bytes: blob.size, w: targetW, h: targetH, frames: frames.length })
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!result) return
    const link = document.createElement('a')
    link.href = result.url
    link.download = `animation-${result.w}x${result.h}.gif`
    link.click()
  }

  return (
    <ToolLayout title="帧序列合成 GIF" description="把多张静态图按顺序拼成动图，适合表情包、步骤演示、产品轮播图">
      <Panel title="选择帧图片" action={<span className="chip">{items.length} 帧</span>}>
        <FilePicker
          accept="image/*"
          multiple
          iconName="image"
          label="选择图片（每张为一帧）"
          hint="可多选或分次追加，顺序即播放顺序"
          onFiles={addFiles}
        />
        {items.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {items.map((item, index) => (
              <div
                key={item.key}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)' }}
              >
                <span className="chip" style={{ minWidth: 26, justifyContent: 'center' }}>{index + 1}</span>
                <img src={item.url} alt={item.name} style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
                  <div className="faint" style={{ fontSize: 12 }}>{item.img.naturalWidth} × {item.img.naturalHeight}</div>
                </div>
                <div className="row">
                  <Button variant="ghost" onClick={() => move(index, -1)} disabled={index === 0}>前移</Button>
                  <Button variant="ghost" onClick={() => move(index, 1)} disabled={index === items.length - 1}>后移</Button>
                  <Button variant="ghost" onClick={() => remove(index)}>移除</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="动图参数">
        <div className="grid2">
          <Field label="输出宽度（px）" hint="高度按首帧比例自动计算">
            <Input value={width} onChange={(value) => { setWidth(value); setResult(null) }} type="number" min={16} max={1600} />
          </Field>
          <Field label={`每帧时长 ${delay} ms`} hint={`约 ${(1000 / Math.max(1, delay)).toFixed(1)} 帧/秒`}>
            <Range value={delay} onChange={(value) => { setDelay(value); setResult(null) }} min={20} max={1000} step={10} ariaLabel="每帧时长" />
          </Field>
          <Field label="循环次数" hint="0 表示无限循环">
            <Input value={loop} onChange={(value) => { setLoop(value); setResult(null) }} type="number" min={0} max={65535} />
          </Field>
          <Field label="颜色数量">
            <Select
              value={colors}
              onChange={(value) => { setColors(value); setResult(null) }}
              options={[
                { value: '32', label: '32 色（最小体积）' },
                { value: '64', label: '64 色' },
                { value: '128', label: '128 色（推荐）' },
                { value: '256', label: '256 色（最佳画质）' },
              ]}
            />
          </Field>
          <Field label="缩放方式">
            <Select
              value={fit}
              onChange={(value) => { setFit(value); setResult(null) }}
              options={[
                { value: 'cover', label: '裁剪填满（不留白）' },
                { value: 'contain', label: '完整显示（留白）' },
              ]}
            />
          </Field>
          <Field label="留白底色" hint="缩放方式为完整显示时生效">
            <Input value={bg} onChange={(value) => { setBg(value); setResult(null) }} placeholder="#ffffff" />
          </Field>
        </div>
        <Field label="颜色抖动" hint="渐变更平滑，但体积略大">
          <Select
            value={dither ? 'on' : 'off'}
            onChange={(value) => { setDither(value === 'on'); setResult(null) }}
            options={[
              { value: 'off', label: '关闭' },
              { value: 'on', label: '开启' },
            ]}
          />
        </Field>
        <div className="row" style={{ marginTop: 6 }}>
          <Button onClick={build} disabled={items.length < 2 || busy}>
            {busy ? '合成中…' : items.length < 2 ? '至少需要 2 帧' : '合成 GIF'}
          </Button>
          <Button variant="ghost" onClick={download} disabled={!result}>下载 GIF</Button>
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
        action={<span className="chip">{result ? `${result.frames} 帧 · ${result.w}×${result.h} · ${formatFileSize(result.bytes)}` : '未合成'}</span>}
      >
        {result ? (
          <img src={result.url} alt="GIF 预览" style={{ maxWidth: '100%', borderRadius: 10, border: '1px solid var(--border)' }} />
        ) : (
          <div className="faint" style={{ fontSize: 13 }}>选好帧图与参数后点「合成 GIF」</div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>所有帧会统一到首帧比例，其余帧按「裁剪填满」或「完整显示」适配，不会拉伸变形。</li>
          <li>GIF 最多 256 色，颜色数越少体积越小；照片类素材建议 128 色并开启抖动。</li>
          <li>编码器为项目内置实现，纯前端完成，不依赖任何外部服务。</li>
          <li>帧数很多时合成本身耗时较长，请等按钮恢复再操作。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = Number.parseInt(full || 'ffffff', 16)
  if (!Number.isFinite(value)) return [255, 255, 255]
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}
