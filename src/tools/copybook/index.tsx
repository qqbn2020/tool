import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented, TextBox } from '../../shared/components/Controls'

const W = 1240
const H = 1754

type Grid = 'tian' | 'mi' | 'square'

export default function CopybookTool() {
  const [text, setText] = useState('静夜思 床前明月光 疑是地上霜 举头望明月 低头思故乡')
  const [grid, setGrid] = useState<Grid>('tian')
  const [cols, setCols] = useState(10)
  const [trace, setTrace] = useState<'on' | 'off'>('on')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)

    const margin = 76
    const cell = (W - margin * 2) / cols
    const rows = Math.floor((H - margin * 2 - 60) / cell)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.2

    const drawCell = (x: number, y: number) => {
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1.6
      ctx.strokeRect(x, y, cell, cell)
      ctx.strokeStyle = '#dbe3ee'
      ctx.lineWidth = 1
      ctx.setLineDash([6, 6])
      if (grid === 'tian' || grid === 'mi') {
        ctx.beginPath()
        ctx.moveTo(x + cell / 2, y)
        ctx.lineTo(x + cell / 2, y + cell)
        ctx.moveTo(x, y + cell / 2)
        ctx.lineTo(x + cell, y + cell / 2)
        ctx.stroke()
      }
      if (grid === 'mi') {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + cell, y + cell)
        ctx.moveTo(x + cell, y)
        ctx.lineTo(x, y + cell)
        ctx.stroke()
      }
      ctx.setLineDash([])
    }

    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('练字帖', W / 2, margin + 4)

    const chars = text.replace(/\s+/g, '').split('')
    let index = 0
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = margin + c * cell
        const y = margin + 60 + r * cell
        drawCell(x, y)
        const char = chars[index]
        index += 1
        if (!char) continue
        const perRow = c
        const faint = trace === 'on' && perRow > 0
        ctx.fillStyle = faint ? '#cfd8e3' : '#1f2937'
        ctx.font = 'bold ' + Math.round(cell * 0.72) + 'px "Kaiti SC", "KaiTi", "STKaiti", serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(char, x + cell / 2, y + cell * 0.54)
      }
    }
    ctx.textBaseline = 'alphabetic'
  })

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '字帖.png'
    link.click()
  }

  return (
    <ToolLayout description="输入要练的字，生成田字格／米字格／方格字帖，每行首字深色、其余浅色描红，A4 尺寸可打印">
      <Panel title="内容与样式">
        <TextBox value={text} onChange={setText} rows={3} placeholder="输入要练的字，空格与换行会被忽略" />
        <div className="row" style={{ gap: 18, marginTop: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented value={grid} onChange={(value) => setGrid(value)} options={[{ value: 'tian', label: '田字格' }, { value: 'mi', label: '米字格' }, { value: 'square', label: '方格' }]} />
          <Segmented value={trace} onChange={(value) => setTrace(value)} options={[{ value: 'on', label: '描红模式' }, { value: 'off', label: '全部深色' }]} />
          <div className="stack" style={{ gap: 6, minWidth: 170 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>每行 {cols} 字</span>
            <Range value={cols} onChange={setCols} min={6} max={16} ariaLabel="每行字数" />
          </div>
          <Button onClick={save}>导出 PNG</Button>
        </div>
      </Panel>

      <Panel title="预览（A4 1240×1754）">
        <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', maxWidth: 520, height: 'auto', border: '1px solid var(--border)', borderRadius: 8, background: '#fff' }} />
      </Panel>
    </ToolLayout>
  )
}
