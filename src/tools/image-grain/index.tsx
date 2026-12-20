import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

export default function ImageGrainTool() {
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [amount, setAmount] = useState(22)
  const [mono, setMono] = useState<'on' | 'off'>('on')
  const [shadowOnly, setShadowOnly] = useState<'on' | 'off'>('off')
  const [seed, setSeed] = useState(1)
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
      const data = context.getImageData(0, 0, width, height)
      const pixels = data.data

      // 固定种子的线性同余伪随机，保证同样的参数得到同样的颗粒
      let state = (seed * 9301 + 49297) % 233280
      const random = () => {
        state = (state * 9301 + 49297) % 233280
        return state / 233280
      }

      const strength = amount * 1.6
      for (let i = 0; i < pixels.length; i += 4) {
        const luminance = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
        if (shadowOnly === 'on' && luminance > 160) continue
        const noise = (random() - 0.5) * strength * (shadowOnly === 'on' ? 1.4 : 1)
        if (mono === 'on') {
          pixels[i] = Math.max(0, Math.min(255, pixels[i] + noise))
          pixels[i + 1] = Math.max(0, Math.min(255, pixels[i + 1] + noise))
          pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] + noise))
        } else {
          pixels[i] = Math.max(0, Math.min(255, pixels[i] + noise))
          pixels[i + 1] = Math.max(0, Math.min(255, pixels[i + 1] + (random() - 0.5) * strength))
          pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] + (random() - 0.5) * strength))
        }
      }
      context.putImageData(data, 0, 0)
      setInfo(`${width} × ${height} 像素，强度 ${amount}%，种子 ${seed}`)
    }
    image.src = src
    return () => {
      alive = false
    }
  }, [src, amount, mono, shadowOnly, seed])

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
      link.download = `${name || 'image'}-grain.png`
      link.click()
      URL.revokeObjectURL(url)
      toast('已开始下载', 'success')
    }, 'image/png')
  }

  return (
    <ToolLayout
      title="图片胶片颗粒"
      description="给照片叠一层可控的噪点，做出胶片、老照片或手冲风格。颗粒用固定种子生成，同一组参数每次结果相同，方便反复对比。"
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

      <Panel title="颗粒">
        <Field label={`强度 ${amount}%`}>
          <Range value={amount} onChange={setAmount} min={0} max={60} step={1} ariaLabel="颗粒强度" />
        </Field>
        <div className="grid2">
          <Field label="颗粒色">
            <Segmented
              value={mono}
              onChange={value => setMono(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '黑白颗粒' },
                { value: 'off', label: '彩色颗粒' },
              ]}
            />
          </Field>
          <Field label="作用范围">
            <Segmented
              value={shadowOnly}
              onChange={value => setShadowOnly(value as 'on' | 'off')}
              options={[
                { value: 'off', label: '全图' },
                { value: 'on', label: '只暗部' },
              ]}
            />
          </Field>
        </div>
        <Field label="随机种子" hint="换一个种子得到另一种颗粒分布">
          <div className="row" style={{ gap: 8 }}>
            <Range value={seed} onChange={setSeed} min={1} max={20} step={1} ariaLabel="随机种子" />
            <Button variant="ghost" onClick={() => setSeed(value => (value % 20) + 1)}>换一批</Button>
          </div>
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

      <Panel title="说明">
        <ResultBox
          value={'颗粒做法：每个像素叠加 ±(强度 × 1.6) 的随机偏移，逐通道或三通道同值。\n用线性同余伪随机并固定种子，同一参数可复现，便于对比不同强度。\n只作用暗部时会跳过亮度 > 160 的像素，模拟真实胶片亮部颗粒更细的表现。'}
          rows={5}
        />
        <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>20% 左右接近 ISO 400 彩色负片观感，超过 40% 会明显影响细节。</li>
          <li>颗粒在导出 PNG 后仍保留；若要控制体积可再转 JPEG（质量 90 以上）。</li>
          <li>预览限制最长边 1200 px，导出分辨率与预览一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
