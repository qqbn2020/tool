import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

const ALL_SIZES = [16, 24, 32, 48, 64, 128, 256]

/** 把若干 PNG 重打包成 ICO 容器（ICO 允许直接内嵌 PNG 数据） */
function buildIco(images: { size: number; data: Uint8Array }[]): Uint8Array {
  const headerSize = 6 + images.length * 16
  const total = headerSize + images.reduce((n, i) => n + i.data.length, 0)
  const out = new Uint8Array(total)
  const view = new DataView(out.buffer)
  view.setUint16(0, 0, true)               // reserved
  view.setUint16(2, 1, true)               // type: 1 = icon
  view.setUint16(4, images.length, true)   // count
  let offset = headerSize
  images.forEach((img, i) => {
    const base = 6 + i * 16
    out[base] = img.size >= 256 ? 0 : img.size        // width
    out[base + 1] = img.size >= 256 ? 0 : img.size    // height
    out[base + 2] = 0                                   // palette
    out[base + 3] = 0                                   // reserved
    view.setUint16(base + 4, 1, true)                   // planes
    view.setUint16(base + 6, 32, true)                  // bpp
    view.setUint32(base + 8, img.data.length, true)     // bytes in resource
    view.setUint32(base + 12, offset, true)             // offset
    out.set(img.data, offset)
    offset += img.data.length
  })
  return out
}

export default function IcoGenTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [name, setName] = useState('favicon')
  const [sourceSize, setSourceSize] = useState('')
  const [preset, setPreset] = useState('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const previewUrlRef = useRef<string>('')
  const toast = useToast()

  const load = (files: File[]) => {
    const f = files[0]
    if (!f) return
    setError(''); setImage(null)
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setName(f.name.replace(/\.[^.]+$/, ''))
      setSourceSize(`${img.naturalWidth} × ${img.naturalHeight} · ${formatFileSize(f.size)}`)
      // 预览用的 blob URL 需要保留（img.src 还在引用），下一次选择时再统一回收
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = url
    }
    img.onerror = () => { setError('图片解析失败，请用 PNG 或 JPG'); URL.revokeObjectURL(url) }
    img.src = url
  }

  const run = async () => {
    if (!image) return
    setBusy(true); setError('')
    try {
      const sizes = preset === 'all' ? ALL_SIZES : preset === 'web' ? [16, 32, 48] : [16, 32, 48, 256]
      const images: { size: number; data: Uint8Array }[] = []
      for (const s of sizes) {
        const canvas = document.createElement('canvas')
        canvas.width = s
        canvas.height = s
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('Canvas 不可用')
        ctx.imageSmoothingQuality = 'high'
        // 等比缩放并居中，避免非方形图片被拉伸
        const ratio = Math.min(s / image.naturalWidth, s / image.naturalHeight)
        const w = image.naturalWidth * ratio
        const h = image.naturalHeight * ratio
        ctx.drawImage(image, (s - w) / 2, (s - h) / 2, w, h)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (!blob) throw new Error('PNG 编码失败')
        images.push({ size: s, data: new Uint8Array(await blob.arrayBuffer()) })
      }
      const ico = buildIco(images)
      const blob = new Blob([ico as unknown as BlobPart], { type: 'image/x-icon' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${name}.ico`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast(`已生成 ${sizes.join('/')} 共 ${images.length} 个尺寸的 ICO`, 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败')
    } finally { setBusy(false) }
  }

  return (
    <ToolLayout description="用一张方形 PNG 生成多尺寸 .ico 网站图标，Windows 资源管理器与浏览器地址栏都能正确显示">
      <Panel title="选择图片">
        <FilePicker
          accept="image/*"
          iconName="image"
          label="选择 PNG / JPG 图片"
          hint="建议使用正方形图片（如 512×512），非方形会自动居中留白"
          fileName={image ? name : undefined}
          fileMeta={sourceSize || undefined}
          onFiles={load}
        />
        {image && (
          <div style={{ marginTop: 12, textAlign: 'center' }}>
            <img src={image.src} alt="来源图片" style={{ maxWidth: 160, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }} />
          </div>
        )}
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="输出尺寸">
        <div className="grid2">
          <Field label="尺寸组合">
            <Select
              value={preset}
              onChange={setPreset}
              options={[
                { value: 'all', label: '全部（16/24/32/48/64/128/256）' },
                { value: 'web', label: '仅网页（16/32/48）' },
                { value: 'win', label: 'Windows（16/32/48/256）' },
              ]}
              ariaLabel="尺寸组合"
            />
          </Field>
          <Field label="文件名">
            <div className="row" style={{ gap: 8, alignItems: 'center' }}>
              <span className="mono faint">{name}</span>
              <span className="mono faint">.ico</span>
            </div>
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!image || busy}>{busy ? '生成中…' : '生成并下载 ICO'}</Button>
        </div>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
          ICO 内嵌的是各尺寸 PNG，文件体积通常几十 KB；网站引用方式：把 favicon.ico 放到根目录，或写
          <span className="mono"> &lt;link rel="icon" href="/favicon.ico"&gt;</span>。
        </p>
      </Panel>
    </ToolLayout>
)
}

