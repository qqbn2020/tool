import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

type Mode = 'sharpen' | 'soften' | 'emboss'

const buildKernel = (mode: Mode, strength: number): number[] => {
  const s = strength / 100
  if (mode === 'sharpen') {
    const edge = -s
    return [0, edge, 0, edge, 1 + 4 * s, edge, 0, edge, 0]
  }
  if (mode === 'soften') {
    // 高斯 3×3 与单位矩阵按强度混合
    const gauss = [1, 2, 1, 2, 4, 2, 1, 2, 1].map(v => v / 16)
    const identity = [0, 0, 0, 0, 1, 0, 0, 0, 0]
    return gauss.map((v, i) => v * s + identity[i] * (1 - s))
  }
  return [-2 * s, -s, 0, -s, 1, s, 0, s, 2 * s]
}

const convolve = (source: ImageData, kernel: number[]): ImageData => {
  const { width, height, data } = source
  const out = new ImageData(width, height)
  const result = out.data
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        let sum = 0
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const px = Math.min(width - 1, Math.max(0, x + kx))
            const py = Math.min(height - 1, Math.max(0, y + ky))
            const index = (py * width + px) * 4 + channel
            sum += data[index] * kernel[(ky + 1) * 3 + (kx + 1)]
          }
        }
        result[offset + channel] = Math.max(0, Math.min(255, Math.round(sum)))
      }
      result[offset + 3] = data[offset + 3]
    }
  }
  return out
}

export default function ImageSharpenTool() {
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [mode, setMode] = useState<Mode>('sharpen')
  const [strength, setStrength] = useState(60)
  const [info, setInfo] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const toast = useToast()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !src) return
    let alive = true
    const image = new Image()
    image.onload = () => {
      if (!alive) return
      const maxSide = 1200
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(image, 0, 0, width, height)
      const original = context.getImageData(0, 0, width, height)
      const kernel = buildKernel(mode, strength)
      context.putImageData(convolve(original, kernel), 0, 0)
      setInfo(`${width} × ${height} 像素，卷积核 [${kernel.map(v => v.toFixed(2)).join(', ')}]`)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src, mode, strength])

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast('请选择图片文件', 'error')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setSrc(String(reader.result))
      setName(file.name.replace(/\.[^.]+$/, '') || 'image')
    }
    reader.readAsDataURL(file)
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !src) return
    canvas.toBlob(blob => {
      if (!blob) {
        toast('导出失败', 'error')
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${name || 'image'}-${mode}.png`
      link.click()
      URL.revokeObjectURL(url)
      toast('已开始下载', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="图片锐化与柔化"
      description="用 3×3 卷积核对图片做锐化、柔化或浮雕效果。锐化能救回压缩后发糊的边缘，柔化适合做轻微的磨皮与景深过渡。全部在本地 Canvas 完成，图片不上传。"
    >
      <Panel title="选择图片">
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
            background: 'var(--surface-2)',
            cursor: 'pointer',
          }}
        >
          <input
            type="file"
            accept="image/*"
            onChange={event => onFile(event.target.files?.[0])}
            style={{ display: 'none' }}
          />
          选择图片
        </label>
        {info && <div className="faint" style={{ marginTop: 10 }}>{info}</div>}
        {!src && <div className="faint" style={{ marginTop: 10 }}>尚未选择图片</div>}
      </Panel>

      <Panel title="效果">
        <Field label="模式">
          <Segmented
            value={mode}
            onChange={value => setMode(value as Mode)}
            options={[
              { value: 'sharpen', label: '锐化' },
              { value: 'soften', label: '柔化' },
              { value: 'emboss', label: '浮雕' },
            ]}
          />
        </Field>
        <Field label={`强度 ${strength}%`}>
          <Range value={strength} onChange={setStrength} min={0} max={100} step={1} ariaLabel="强度" />
        </Field>
        <div className="faint">
          {mode === 'sharpen'
            ? '锐化超过 70% 会在高对比边缘出现白边与噪点，人物照片建议 40–60%。'
            : mode === 'soften'
              ? '柔化到 100% 时相当于 3×3 高斯模糊，只适合轻微柔焦。'
              : '浮雕把亮度差转成凹凸感，强度越大立体感越强。'}
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: 12, textAlign: 'center' }}>
          <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto', borderRadius: 'var(--radius-sm)' }} />
          {!src && <div className="faint">选择图片后在这里预览</div>}
        </div>
        <div style={{ marginTop: 12 }}>
          <Button onClick={download} disabled={!src}>导出 PNG</Button>
        </div>
      </Panel>

      <Panel title="原理">
        <ResultBox
          value={'锐化核（强度 a）:\n[ 0   -a    0 ]\n[-a  1+4a  -a ]\n[ 0   -a    0 ]\n\n柔化核：3×3 高斯 [1 2 1; 2 4 2; 1 2 1] / 16，按强度与原图混合\n\n浮雕核:\n[-2a  -a   0 ]\n[ -a   1   a ]\n[  0   a  2a ]'}
          rows={12}
        />
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>卷积逐像素取周围 3×3 加权和，权重和为 1 才不改变整体亮度，锐化核正好满足。</li>
          <li>边缘像素用最近邻复制补齐，避免出现黑边。</li>
          <li>预览会先缩到最长边 1200 px，导出分辨率与预览一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
