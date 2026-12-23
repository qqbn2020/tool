import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { downloadBlob } from '../../shared/lib/svg-export'

interface CardData {
  name: string
  title: string
  company: string
  phone: string
  email: string
  site: string
  address: string
}

const FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif'

const W = 1063
const H = 638

const TEMPLATES = [
  { value: 'classic', label: '经典侧栏' },
  { value: 'dark', label: '深色商务' },
  { value: 'gradient', label: '顶部渐层' },
  { value: 'minimal', label: '极简居中' },
]

const COLORS = ['#1d4ed8', '#0f766e', '#b91c1c', '#7c3aed', '#ea580c', '#0f172a', '#0891b2', '#be185d']

const draw = (canvas: HTMLCanvasElement, data: CardData, template: string, accent: string) => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = W
  canvas.height = H
  ctx.clearRect(0, 0, W, H)
  ctx.textBaseline = 'alphabetic'

  const setFont = (size: number, weight = '400', family = FONT) => {
    ctx.font = `${weight} ${size}px ${family}`
  }

  if (template === 'classic') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 26, H)
    ctx.fillStyle = accent
    ctx.globalAlpha = 0.08
    ctx.fillRect(26, 0, 300, H)
    ctx.globalAlpha = 1

    ctx.fillStyle = '#0f172a'
    setFont(62, '700')
    ctx.fillText(data.name || '你的名字', 96, 175)
    ctx.fillStyle = accent
    setFont(28, '500')
    ctx.fillText(data.title, 100, 226)

    ctx.fillStyle = '#334155'
    setFont(26, '600')
    ctx.fillText(data.company, 96, 470)

    ctx.fillStyle = '#64748b'
    setFont(22, '400')
    const rows = [data.phone, data.email, data.site, data.address].filter(Boolean)
    rows.forEach((row, index) => {
      ctx.fillText(row, 96, 512 + index * 34)
    })

    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(96, 262)
    ctx.lineTo(216, 262)
    ctx.stroke()
    return
  }

  if (template === 'dark') {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, W, H)
    const grad = ctx.createLinearGradient(0, 0, 470, H)
    grad.addColorStop(0, accent)
    grad.addColorStop(1, '#0b1220')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 430, H)

    ctx.fillStyle = '#ffffff'
    setFont(58, '700')
    ctx.fillText(data.name || '你的名字', 64, 300)
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    setFont(24, '500')
    ctx.fillText(data.title, 66, 344)
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    setFont(22, '400')
    ctx.fillText(data.company, 66, 520)

    ctx.fillStyle = '#e2e8f0'
    setFont(23, '400')
    const rows = [data.phone, data.email, data.site, data.address].filter(Boolean)
    rows.forEach((row, index) => {
      ctx.fillText(row, 486, 250 + index * 46)
    })
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(474, 244, 5, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  if (template === 'gradient') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    const grad = ctx.createLinearGradient(0, 0, W, 250)
    grad.addColorStop(0, accent)
    grad.addColorStop(1, '#ffffff')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, 210)

    ctx.fillStyle = '#ffffff'
    setFont(60, '700')
    ctx.fillText(data.name || '你的名字', 72, 122)
    setFont(26, '400')
    ctx.fillText(data.title, 74, 168)

    ctx.fillStyle = '#0f172a'
    setFont(30, '600')
    ctx.fillText(data.company, 72, 288)

    ctx.fillStyle = '#475569'
    setFont(23, '400')
    const rows = [data.phone, data.email, data.site, data.address].filter(Boolean)
    rows.forEach((row, index) => {
      ctx.fillText(row, 72, 356 + index * 42)
    })

    ctx.strokeStyle = accent
    ctx.globalAlpha = 0.35
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, W - 2, H - 2)
    ctx.globalAlpha = 1
    return
  }

  // minimal
  ctx.fillStyle = '#fbfbfa'
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 2
  ctx.strokeRect(34, 34, W - 68, H - 68)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#111827'
  setFont(56, '600')
  ctx.fillText(data.name || '你的名字', W / 2, 232)
  ctx.fillStyle = accent
  setFont(24, '400')
  ctx.fillText(data.title, W / 2, 278)

  ctx.fillStyle = '#374151'
  setFont(24, '500')
  ctx.fillText(data.company, W / 2, 380)

  ctx.fillStyle = '#6b7280'
  setFont(21, '400')
  const rows = [data.phone, data.email, data.site, data.address].filter(Boolean)
  rows.forEach((row, index) => {
    ctx.fillText(row, W / 2, 446 + index * 34)
  })
  ctx.textAlign = 'left'
  ctx.fillStyle = accent
  ctx.fillRect(W / 2 - 40, 300, 80, 3)
}

export default function NamecardTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [data, setData] = useState<CardData>({
    name: '林一鸣',
    title: '产品总监 Product Director',
    company: '果果科技 GUGUO TECH',
    phone: '手机 138 0000 0000',
    email: 'lin@guguo.dev',
    site: 'www.guguo.dev',
    address: '武汉市洪山区光谷大道 8 号',
  })
  const [template, setTemplate] = useState('classic')
  const [accent, setAccent] = useState(COLORS[0])

  const update = (key: keyof CardData, value: string) => setData((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, data, template, accent)
  }, [data, template, accent])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `名片-${data.name || '未命名'}.png`)
    }, 'image/png')
  }

  return (
    <ToolLayout title="名片生成器" description="90×54mm 标准尺寸、300dpi，四套版式换配色即可交印">
      <Panel title="名片信息">
        <div className="grid2">
          <Field label="姓名">
            <Input value={data.name} onChange={(value) => update('name', value)} placeholder="林一鸣" />
          </Field>
          <Field label="职位">
            <Input value={data.title} onChange={(value) => update('title', value)} placeholder="产品总监" />
          </Field>
          <Field label="公司">
            <Input value={data.company} onChange={(value) => update('company', value)} placeholder="果果科技" />
          </Field>
          <Field label="电话">
            <Input value={data.phone} onChange={(value) => update('phone', value)} placeholder="138 0000 0000" />
          </Field>
          <Field label="邮箱">
            <Input value={data.email} onChange={(value) => update('email', value)} placeholder="hi@example.com" />
          </Field>
          <Field label="网址">
            <Input value={data.site} onChange={(value) => update('site', value)} placeholder="www.example.com" />
          </Field>
          <Field label="地址" hint="可留空，留空则不占位">
            <Input value={data.address} onChange={(value) => update('address', value)} placeholder="武汉市洪山区…" />
          </Field>
          <Field label="版式">
            <Select value={template} onChange={setTemplate} options={TEMPLATES} />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <span className="faint" style={{ fontSize: 12 }}>主色</span>
          {COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setAccent(color)}
              title={color}
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: color,
                border: accent === color ? '2px solid var(--text)' : '2px solid transparent',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      </Panel>

      <Panel title="预览" action={<Button onClick={download}>下载 PNG（300dpi）</Button>}>
        <canvas ref={canvasRef} style={{ width: '100%', maxWidth: 620, borderRadius: 10, boxShadow: '0 10px 30px rgba(15,23,42,0.18)', display: 'block' }} />
        <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>
          输出 1063×638 像素，即 90×54mm、300dpi，出血位请交给印厂处理
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>所有文字都是现画现渲染，改完立即生效，不需要点生成。</li>
          <li>联系方式填几行就显示几行，留空的字段不会留白坑。</li>
          <li>要印刷建议再加 3mm 出血；做电子名片直接发这张 PNG 就够清晰。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
