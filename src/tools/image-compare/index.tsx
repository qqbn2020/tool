import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Range } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

export default function ImageCompareTool() {
  const [before, setBefore] = useState<string>('')
  const [after, setAfter] = useState<string>('')
  const [pos, setPos] = useState(50)
  const [dims, setDims] = useState('')
  const toast = useToast()
  const urlRefs = useRef<string[]>([])

  useEffect(() => () => { urlRefs.current.forEach((u) => URL.revokeObjectURL(u)) }, [])

  const pick = (which: 'before' | 'after') => async (files: File[]) => {
    const f = files[0]
    if (!f) return
    const url = URL.createObjectURL(f)
    urlRefs.current.push(url)
    const size = await new Promise<{ w: number; h: number } | null>((resolve) => {
      const img = new Image()
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
      img.onerror = () => resolve(null)
      img.src = url
    })
    if (which === 'before') setBefore(url)
    else setAfter(url)
    if (size) setDims(`${size.w} × ${size.h}`)
  }

  const exportCompare = () => {
    if (!before || !after) { toast('请先选择两张图片', 'error'); return }
    const canvas = document.createElement('canvas')
    Promise.all([before, after].map((src) => new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = src
    }))).then(([a, b]) => {
      const w = a.naturalWidth
      const h = a.naturalHeight
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas 不可用')
      ctx.drawImage(a, 0, 0, w, h)
      ctx.save()
      ctx.beginPath()
      ctx.rect(w * (pos / 100), 0, w, h)
      ctx.clip()
      ctx.drawImage(b, 0, 0, w, h)
      ctx.restore()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(w * (pos / 100) - 2, 0, 4, h)
      canvas.toBlob((blob) => {
        if (!blob) return
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'compare.png'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        toast('对比图已导出', 'success')
      }, 'image/png')
    }).catch((err) => toast(err instanceof Error ? err.message : '导出失败', 'error'))
  }

  return (
    <ToolLayout description="两张图叠放并用滑块揭示差异，适合检查压缩失真、滤镜强度或改版前后对比">
      <Panel title="选择图片">
        <div className="grid2">
          <Field label="原图（左侧）">
            <FilePicker
              accept="image/*"
              compact
              iconName="image"
              label="选择原图"
              fileName={before ? '已选择原图' : undefined}
              onFiles={(files) => { void pick('before')(files) }}
            />
          </Field>
          <Field label="对比图（右侧）">
            <FilePicker
              accept="image/*"
              compact
              iconName="image"
              label="选择对比图"
              fileName={after ? '已选择对比图' : undefined}
              onFiles={(files) => { void pick('after')(files) }}
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, alignItems: 'center' }}>
          <span className="faint" style={{ minWidth: 44 }}>滑块</span>
          <Range value={pos} onChange={setPos} min={0} max={100} ariaLabel="滑块位置" />
          <span className="mono faint" style={{ minWidth: 36 }}>{pos}%</span>
          </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={exportCompare} disabled={!before || !after}>导出对比图</Button>
          {dims && <span className="chip">{dims}</span>}
        </div>
      </Panel>

      {(before || after) && (
        <Panel title="对比预览" action={<span className="faint" style={{ fontSize: 12 }}>拖动下方滑块查看差异</span>}>
          <div style={{ position: 'relative', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', lineHeight: 0 }}>
            {before && <img src={before} alt="原图" style={{ width: '100%', display: 'block' }} />}
            {after && (
              <img
                src={after}
                alt="对比图"
                style={{
                  position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
                  clipPath: `inset(0 0 0 ${pos}%)`,
                }}
              />
            )}
            {before && after && (
              <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${pos}%`, width: 2, background: '#fff', boxShadow: '0 0 6px rgba(0,0,0,.4)' }} />
            )}
          </div>
          <div style={{ marginTop: 12 }}>
            <Range value={pos} onChange={setPos} min={0} max={100} ariaLabel="拖动对比" />
          </div>
          <p className="faint" style={{ marginTop: 8, lineHeight: 1.7 }}>
            对比图按原图尺寸裁切显示，两张图比例不同时右侧可能被拉伸，建议用同尺寸图片。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
