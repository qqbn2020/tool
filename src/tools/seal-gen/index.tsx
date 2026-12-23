import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Segmented } from '../../shared/components/Controls'

const SIZE = 520

export default function SealGenTool() {
  const [arcText, setArcText] = useState('示例科技有限公司')
  const [centerText, setCenterText] = useState('')
  const [color, setColor] = useState('#c81e1e')
  const [thickness, setThickness] = useState(8)
  const [textSize, setTextSize] = useState(34)
  const [weather, setWeather] = useState(30)
  const [shape, setShape] = useState<'round' | 'oval'>('round')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = SIZE
    canvas.height = SIZE
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, SIZE, SIZE)
    ctx.strokeStyle = color
    ctx.fillStyle = color
    const cx = SIZE / 2
    const cy = SIZE / 2
    const radius = shape === 'round' ? SIZE / 2 - 26 : SIZE / 2 - 40

    ctx.lineWidth = thickness
    ctx.beginPath()
    if (shape === 'round') {
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    } else {
      ctx.ellipse(cx, cy, radius, radius * 0.68, 0, 0, Math.PI * 2)
    }
    ctx.stroke()

    const chars = arcText.trim().split('')
    if (chars.length > 0) {
      const span = Math.min(Math.PI * 1.5, chars.length * 0.34)
      const start = -Math.PI / 2 - span / 2 + (chars.length > 12 ? -Math.PI * 0.18 : 0)
      const textRadius = radius - thickness - textSize * 0.65
      ctx.font = 'bold ' + textSize + 'px "Songti SC", "SimSun", serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      chars.forEach((char, index) => {
        const angle = start + (span / Math.max(1, chars.length - 1)) * index
        const x = cx + Math.cos(angle) * textRadius
        const y = cy + Math.sin(angle) * textRadius
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(angle + Math.PI / 2)
        ctx.fillText(char, 0, 0)
        ctx.restore()
      })
    }

    if (centerText.trim()) {
      ctx.font = 'bold ' + Math.round(textSize * 0.95) + 'px "Songti SC", "SimSun", serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const lines = centerText.trim().split('')
      const lineHeight = textSize * 1.05
      const startY = cy - ((lines.length - 1) * lineHeight) / 2
      lines.forEach((char, index) => ctx.fillText(char, cx, startY + index * lineHeight))
    } else {
      const starSize = radius * 0.32
      ctx.beginPath()
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? starSize : starSize * 0.42
        const angle = -Math.PI / 2 + (Math.PI / 5) * i
        const x = cx + Math.cos(angle) * r
        const y = cy + Math.sin(angle) * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
    }

    if (weather > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      const dots = Math.round((weather / 100) * 2200)
      for (let i = 0; i < dots; i += 1) {
        const a = Math.random() * Math.PI * 2
        const r = Math.random() * radius
        const x = cx + Math.cos(a) * r
        const y = cy + Math.sin(a) * r
        ctx.beginPath()
        ctx.arc(x, y, Math.random() * 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  }

  useEffect(() => {
    draw()
  })

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '印章.png'
    link.click()
  }

  return (
    <ToolLayout description="生成圆形／椭圆电子印章：环形单位名、中心五角星或文字、做旧颗粒，导出透明底 PNG">
      <Panel title="印章内容">
        <div className="row" style={{ gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="环形文字" inline hint="沿圆弧排列，建议 6–14 个字"><Input value={arcText} onChange={setArcText} ariaLabel="环形文字" style={{ width: 260 }} /></Field>
          <Field label="中心文字" inline hint="留空则显示五角星"><Input value={centerText} onChange={setCenterText} ariaLabel="中心文字" style={{ width: 160 }} /></Field>
          <Field label="颜色" inline><Input value={color} onChange={setColor} type="text" ariaLabel="颜色" style={{ width: 110 }} /></Field>
          <Segmented value={shape} onChange={(value) => setShape(value)} options={[{ value: 'round', label: '圆章' }, { value: 'oval', label: '椭圆章' }]} />
        </div>
        <div className="row" style={{ gap: 18, marginTop: 14, flexWrap: 'wrap' }}>
          <div className="stack" style={{ gap: 6, minWidth: 160 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>边框粗细 {thickness}</span>
            <Range value={thickness} onChange={setThickness} min={2} max={20} ariaLabel="边框粗细" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 160 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>文字大小 {textSize}</span>
            <Range value={textSize} onChange={setTextSize} min={16} max={60} ariaLabel="文字大小" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 160 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>做旧强度 {weather}</span>
            <Range value={weather} onChange={setWeather} min={0} max={100} ariaLabel="做旧强度" />
          </div>
          <Button onClick={save}>导出 PNG</Button>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
          <canvas ref={canvasRef} width={SIZE} height={SIZE} style={{ width: 300, height: 300, background: 'repeating-conic-gradient(#f1f5f9 0% 25%, #ffffff 0% 50%) 50% / 20px 20px', borderRadius: 12 }} />
        </div>
        <p className="faint" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8 }}>
          导出为透明底 PNG，可直接叠在合同、证明文件、图片上。仅供个人排版与学习使用，伪造印章属于违法行为。
        </p>
      </Panel>
    </ToolLayout>
  )
}
