import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'

export default function SvgToPngTool() {
  const [svgText, setSvgText] = useState('')
  const [fileName, setFileName] = useState('svg')
  const [width, setWidth] = useState('512')
  const [scale, setScale] = useState('1')
  const [bg, setBg] = useState<'#ffffff' | 'transparent'>('#ffffff')
  const [preview, setPreview] = useState('')
  const [sizeText, setSizeText] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const load = async (files: File[]) => {
    const f = files[0]
    if (!f) return
    setError(''); setPreview(''); setSizeText('')
    try {
      const text = await f.text()
      if (!/<svg[\s>]/i.test(text)) throw new Error('文件里没有找到 <svg> 标签')
      setSvgText(text)
      setFileName(f.name.replace(/\.svg$/i, ''))
    } catch (err) {
      setError(err instanceof Error ? err.message : '读取失败')
    }
  }

  const run = async () => {
    if (!svgText) return
    setError(''); setSizeText('')
    try {
      const targetW = Math.max(16, Math.min(8000, Number(width) || 512))
      const ratio = Number(scale) || 1
      const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(svgBlob)
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image()
        i.onload = () => resolve(i)
        i.onerror = () => reject(new Error('SVG 解析失败，可能含有外部引用或脚本'))
        i.src = url
      })
      const w = img.naturalWidth || targetW
      const h = img.naturalHeight || targetW
      const outW = Math.round(targetW * ratio)
      const outH = Math.round((h / w) * outW)
      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持 Canvas')
      if (bg !== 'transparent') {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, outW, outH)
      }
      ctx.drawImage(img, 0, 0, outW, outH)
      URL.revokeObjectURL(url)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('PNG 编码失败')
      setPreview(URL.createObjectURL(blob))
      setSizeText(`${outW} × ${outH} · ${formatFileSize(blob.size)}`)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${fileName}.png`
      a.click()
      toast('PNG 已导出', 'success')
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  return (
    <ToolLayout description="把矢量 SVG 渲染成位图 PNG，透明背景可保留。含有外链图片或脚本的 SVG 可能无法渲染">
      <Panel title="选择 SVG">
        <FilePicker
          accept=".svg,image/svg+xml"
          iconName="image"
          label="选择 SVG 文件"
          hint="也可以直接把 SVG 文件拖进来"
          fileName={svgText ? `${fileName}.svg` : undefined}
          onFiles={(files) => { void load(files) }}
        />
      </Panel>

      <Panel title="输出设置">
        <div className="grid2">
          <Field label="目标宽度（px）">
            <Input type="number" value={width} onChange={setWidth} min={16} max={8000} step={16} />
          </Field>
          <Field label="倍率">
            <Select
              value={scale}
              onChange={setScale}
              options={[{ value: '1', label: '1x' }, { value: '2', label: '2x（高清）' }, { value: '3', label: '3x' }, { value: '4', label: '4x' }]}
              ariaLabel="倍率"
            />
          </Field>
          <Field label="背景">
            <Select
              value={bg}
              onChange={(v) => setBg(v as '#ffffff' | 'transparent')}
              options={[{ value: '#ffffff', label: '白色' }, { value: 'transparent', label: '透明' }]}
              ariaLabel="背景"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button onClick={() => void run()} disabled={!svgText}>{svgText ? '转换并下载 PNG' : '先选择 SVG'}</Button>
          {sizeText && <span className="chip">{sizeText}</span>}
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      {preview && (
        <Panel title="预览">
          <div style={{ padding: 16, background: 'var(--surface-2)', textAlign: 'center', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
            <img src={preview} alt="PNG 预览" style={{ maxWidth: '100%' }} />
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
