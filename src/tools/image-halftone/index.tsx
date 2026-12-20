import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

export default function ImageHalftoneTool() {
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [cell, setCell] = useState(8)
  const [angle, setAngle] = useState(45)
  const [mode, setMode] = useState<'dot' | 'line'>('dot')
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
      const maxSide = 900
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight))
      const width = Math.max(1, Math.round(image.naturalWidth * scale))
      const height = Math.max(1, Math.round(image.naturalHeight * scale))
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) return

      const source = document.createElement('canvas')
      source.width = width
      source.height = height
      const sourceContext = source.getContext('2d')
      if (!sourceContext) return
      sourceContext.drawImage(image, 0, 0, width, height)
      const pixels = sourceContext.getImageData(0, 0, width, height).data

      context.fillStyle = '#fff'
      context.fillRect(0, 0, width, height)
      context.fillStyle = '#111'

      // 旋转坐标系后按网格取局部平均亮度
      context.save()
      context.translate(width / 2, height / 2)
      context.rotate((angle * Math.PI) / 180)

      const diagonal = Math.ceil(Math.hypot(width, height) / 2)
      for (let gy = -diagonal; gy < diagonal; gy += cell) {
        for (let gx = -diagonal; gx < diagonal; gx += cell) {
          // 反向映射回原图坐标取均值
          const cos = Math.cos((-angle * Math.PI) / 180)
          const sin = Math.sin((-angle * Math.PI) / 180)
          const cx = gx + cell / 2
          const cy = gy + cell / 2
          const px = cx * cos - cy * sin + width / 2
          const py = cx * sin + cy * cos + height / 2
          let sum = 0
          let count = 0
          for (let oy = -cell / 2; oy <= cell / 2; oy += 2) {
            for (let ox = -cell / 2; ox <= cell / 2; ox += 2) {
              const sx = Math.round(px + ox)
              const sy = Math.round(py + oy)
              if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue
              const index = (sy * width + sx) * 4
              const luminance = 0.2126 * pixels[index] + 0.7152 * pixels[index + 1] + 0.0722 * pixels[index + 2]
              sum += luminance
              count++
            }
          }
          if (count === 0) continue
          const luminance = sum / count / 255
          const radius = (cell / 2) * (1 - luminance)
          if (mode === 'dot') {
            if (radius > 0.3) {
              context.beginPath()
              context.arc(cx, cy, radius, 0, Math.PI * 2)
              context.fill()
            }
          } else {
            const thickness = Math.max(0.3, cell * (1 - luminance))
            context.fillRect(gx, cy - thickness / 2, cell, thickness)
          }
        }
      }
      context.restore()
      setInfo(`${width} × ${height} 像素，网点 ${cell}px / ${angle}°`)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src, cell, angle, mode])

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
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${name || 'image'}-halftone.png`
      link.click()
      URL.revokeObjectURL(url)
      toast('已开始下载', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="图片半调网点"
      description="模拟报纸印刷的半调网点：把图片切成倾斜的网格，每格用大小不同的圆点表示明暗。网点越大、角度越斜，印刷颗粒感越强。全本地 Canvas 处理。"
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
          <input type="file" accept="image/*" onChange={event => onFile(event.target.files?.[0])} style={{ display: 'none' }} />
          选择图片
        </label>
        {info && <div className="faint" style={{ marginTop: 10 }}>{info}</div>}
        {!src && <div className="faint" style={{ marginTop: 10 }}>尚未选择图片</div>}
      </Panel>

      <Panel title="网点">
        <div className="grid2">
          <Field label="网点间距">
            <Segmented
              value={String(cell)}
              onChange={value => setCell(Number(value))}
              options={[
                { value: '5', label: '5px 细' },
                { value: '8', label: '8px' },
                { value: '14', label: '14px 粗' },
              ]}
            />
          </Field>
          <Field label="图案">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'dot' | 'line')}
              options={[
                { value: 'dot', label: '圆点' },
                { value: 'line', label: '线条' },
              ]}
            />
          </Field>
        </div>
        <Field label={`网屏角度 ${angle}°`}>
          <Range value={angle} onChange={setAngle} min={0} max={90} step={5} ariaLabel="网屏角度" />
        </Field>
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
          value={'半调（halftone）做法：\n1. 把画布旋转到网屏角度（印刷常用 45°，人眼最不敏感）\n2. 按固定间距切网格，每格取原图对应区域的平均亮度\n3. 圆点半径 = 半格 × (1 − 亮度)，越暗点越大\n4. 网格越细越接近灰度图，越粗越像老报纸'}
          rows={8}
        />
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>导出的是白底黑点，可直接叠颜色或做打印稿。</li>
          <li>预览限制最长边 900 px；间距 5 px 在 900 px 宽图上大约 180 列网点。</li>
          <li>线条模式用横向粗细表示明暗，更像老式传真与漫画阴影。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
