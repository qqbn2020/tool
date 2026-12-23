import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

type Op = 'add' | 'sub' | 'mul' | 'div' | 'mix'

interface Item {
  text: string
  answer: number
}

const W = 1240
const H = 1754

const rnd = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))

const build = (op: Op, range: number, count: number): Item[] => {
  const items: Item[] = []
  const seen = new Set<string>()
  let guard = 0
  while (items.length < count && guard < count * 60) {
    guard += 1
    const kinds: Op[] = op === 'mix' ? ['add', 'sub', 'mul', 'div'] : [op]
    const kind = kinds[rnd(0, kinds.length - 1)]
    let text = ''
    let answer = 0
    if (kind === 'add') {
      const a = rnd(1, range)
      const b = rnd(1, range)
      text = a + ' + ' + b + ' ='
      answer = a + b
    } else if (kind === 'sub') {
      const a = rnd(2, range)
      const b = rnd(1, a - 1)
      text = a + ' − ' + b + ' ='
      answer = a - b
    } else if (kind === 'mul') {
      const a = rnd(2, Math.min(9, range))
      const b = rnd(2, 9)
      text = a + ' × ' + b + ' ='
      answer = a * b
    } else {
      const b = rnd(2, 9)
      const answerVal = rnd(2, Math.min(9, Math.max(2, range)))
      text = b * answerVal + ' ÷ ' + b + ' ='
      answer = answerVal
    }
    if (seen.has(text)) continue
    seen.add(text)
    items.push({ text, answer })
  }
  return items
}

export default function MathDrillTool() {
  const [op, setOp] = useState<Op>('mix')
  const [range, setRange] = useState(20)
  const [count, setCount] = useState(50)
  const [withAnswer, setWithAnswer] = useState<'off' | 'on'>('off')
  const [items, setItems] = useState<Item[]>([])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const regenerate = () => setItems(build(op, range, count))

  useEffect(() => {
    if (items.length === 0) setItems(build(op, range, count))
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('口算练习', W / 2, 96)
    ctx.font = '20px "PingFang SC", sans-serif'
    ctx.fillStyle = '#64748b'
    const today = new Date().toLocaleDateString('zh-CN')
    ctx.fillText('姓名 ______________    日期 ' + today + '    用时 ______ 分', W / 2, 140)

    const cols = 4
    const top = 220
    const rowHeight = 58
    const colWidth = (W - 160) / cols
    ctx.textAlign = 'left'
    ctx.font = '24px "Courier New", monospace'
    items.forEach((item, index) => {
      const col = index % cols
      const row = Math.floor(index / cols)
      const x = 80 + col * colWidth
      const y = top + row * rowHeight
      ctx.fillStyle = '#111827'
      ctx.fillText(String(index + 1) + '.', x, y)
      ctx.fillText(item.text, x + 40, y)
    })

    if (withAnswer === 'on') {
      const rows = Math.ceil(items.length / cols)
      const startY = top + rows * rowHeight + 80
      ctx.strokeStyle = '#cbd5e1'
      ctx.beginPath()
      ctx.moveTo(80, startY - 46)
      ctx.lineTo(W - 80, startY - 46)
      ctx.stroke()
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 22px "PingFang SC", sans-serif'
      ctx.fillText('答案', 80, startY - 12)
      ctx.font = '20px "Courier New", monospace'
      ctx.fillStyle = '#334155'
      items.forEach((item, index) => {
        const col = index % cols
        const row = Math.floor(index / cols)
        const x = 80 + col * colWidth
        const y = startY + row * 30
        ctx.fillText(String(index + 1) + '. ' + String(item.answer), x, y)
      })
    }
  }, [items, withAnswer])

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = '口算练习.png'
    link.click()
  }

  return (
    <ToolLayout description="给小学生出口算题：加减乘除与混合，选题量与数值范围，一键导出 A4 练习纸（可带答案）">
      <Panel title="出题设置">
        <div className="row" style={{ gap: 18, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented value={op} onChange={(value) => setOp(value)} options={[{ value: 'add', label: '加法' }, { value: 'sub', label: '减法' }, { value: 'mul', label: '乘法' }, { value: 'div', label: '除法' }, { value: 'mix', label: '混合' }]} />
          <Segmented value={withAnswer} onChange={(value) => setWithAnswer(value)} options={[{ value: 'off', label: '只出题' }, { value: 'on', label: '附答案' }]} />
          <div className="stack" style={{ gap: 6, minWidth: 160 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>数值上限 {range}</span>
            <Range value={range} onChange={setRange} min={10} max={100} step={10} ariaLabel="数值上限" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 160 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>题量 {count}</span>
            <Range value={count} onChange={setCount} min={20} max={120} step={10} ariaLabel="题量" />
          </div>
          <Button onClick={regenerate}>重新出题</Button>
          <Button variant="ghost" onClick={save}>导出 PNG</Button>
        </div>
      </Panel>

      <Panel title="预览（A4）">
        <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', maxWidth: 520, height: 'auto', border: '1px solid var(--border)', borderRadius: 8, background: '#fff' }} />
      </Panel>
    </ToolLayout>
  )
}
