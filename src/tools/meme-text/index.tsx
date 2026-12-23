import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Range, Segmented } from '../../shared/components/Controls'

const PRESETS = ['当我以为今天能下班', '这需求不改了', '已读不回', '让我看看是谁在开会', '再改最后一版']

export default function MemeTextTool() {
  const [top, setTop] = useState('当我以为今天能下班')
  const [bottom, setBottom] = useState('结果需求又变了')
  const [fontSize, setFontSize] = useState(56)
  const [stroke, setStroke] = useState(6)
  const [style, setStyle] = useState<'classic' | 'plain'>('classic')
  const [loaded, setLoaded] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const render = () => {
    const canvas = canvasRef.current
    const image = imageRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const width = image ? Math.min(image.naturalWidth, 1200) : 900
    const scale = image ? width / image.naturalWidth : 1
    const height = image ? Math.round(image.naturalHeight * scale) : 600
    canvas.width = width
    canvas.height = height
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, width, height)
    if (image) ctx.drawImage(image, 0, 0, width, height)

    const drawText = (text: string, y: number, align: 'top' | 'bottom') => {
      if (!text.trim()) return
      ctx.font = 'bold ' + fontSize + 'px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = align === 'top' ? 'top' : 'alphabetic'
      const maxWidth = width - 40
      const words = text.split('')
      const lines: string[] = []
      let line = ''
      words.forEach((char) => {
        const test = line + char
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line)
          line = char
        } else {
          line = test
        }
      })
      if (line) lines.push(line)
      lines.forEach((item, index) => {
        const lineY = align === 'top' ? y + index * fontSize * 1.15 : y - (lines.length - 1 - index) * fontSize * 1.15
        if (style === 'classic') {
          ctx.lineWidth = stroke
          ctx.strokeStyle = '#000000'
          ctx.lineJoin = 'round'
          ctx.strokeText(item, width / 2, lineY)
          ctx.fillStyle = '#ffffff'
          ctx.fillText(item, width / 2, lineY)
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.55)'
          const textWidth = ctx.measureText(item).width
          ctx.fillRect(width / 2 - textWidth / 2 - 10, align === 'top' ? lineY - 6 : lineY - fontSize, textWidth + 20, fontSize * 1.15)
          ctx.fillStyle = '#ffffff'
          ctx.fillText(item, width / 2, lineY)
        }
      })
    }

    drawText(top, fontSize * 0.35, 'top')
    drawText(bottom, height - fontSize * 0.35, 'bottom')
  }

  useEffect(() => {
    render()
  })

  const onFile = (file: File | null) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      imageRef.current = img
      setLoaded(true)
      render()
    }
    img.src = url
  }

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '梗图.png'
    link.click()
  }

  return (
    <ToolLayout description="选一张图，上下各写一句话，自动加粗描边排版，导出就是能直接发的梗图">
      <Panel title="图片与文案">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <input type="file" accept="image/*" onChange={(event) => onFile(event.target.files ? event.target.files[0] : null)} aria-label="选择图片" />
          <Field label="上文字" inline><Input value={top} onChange={setTop} ariaLabel="上文字" style={{ width: 240 }} /></Field>
          <Field label="下文字" inline><Input value={bottom} onChange={setBottom} ariaLabel="下文字" style={{ width: 240 }} /></Field>
        </div>
        <div className="row" style={{ gap: 18, marginTop: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6, minWidth: 170 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>字号 {fontSize}px</span>
            <Range value={fontSize} onChange={setFontSize} min={20} max={110} ariaLabel="字号" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 170 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>描边 {stroke}px</span>
            <Range value={stroke} onChange={setStroke} min={0} max={14} ariaLabel="描边" />
          </div>
          <Segmented value={style} onChange={(value) => setStyle(value)} options={[{ value: 'classic', label: '经典描边' }, { value: 'plain', label: '黑底字幕' }]} />
          <Button onClick={save} disabled={!loaded}>导出 PNG</Button>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {PRESETS.map((item) => (
            <button key={item} type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => setTop(item)}>{item}</button>
          ))}
        </div>
      </Panel>

      <Panel title="预览">
        <canvas ref={canvasRef} style={{ width: '100%', height: 'auto', borderRadius: 12, border: '1px solid var(--border)', background: '#0f172a' }} />
        {!loaded && <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>先选一张图片，再改上下文案，预览会实时更新。</p>}
      </Panel>
    </ToolLayout>
  )
}
