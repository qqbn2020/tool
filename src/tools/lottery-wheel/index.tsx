import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'

interface Entry {
  label: string
  weight: number
}

const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#ef4444', '#14b8a6', '#eab308', '#ec4899']
const SIZE = 420

const parse = (text: string): Entry[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[,，\s]+/)
      const weight = Number(parts[1])
      return { label: parts[0], weight: Number.isFinite(weight) && weight > 0 ? weight : 1 }
    })

export default function LotteryWheelTool() {
  const [text, setText] = useState('一等奖\n二等奖\n三等奖\n谢谢参与')
  const [removeWinner, setRemoveWinner] = useState<'on' | 'off'>('off')
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState('')
  const [history, setHistory] = useState<string[]>([])

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rotationRef = useRef(0)

  const entries = parse(text)

  const draw = (rotation: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = SIZE
    canvas.height = SIZE
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const total = entries.reduce((sum, item) => sum + item.weight, 0) || 1
    const cx = SIZE / 2
    const cy = SIZE / 2
    const radius = SIZE / 2 - 10
    ctx.clearRect(0, 0, SIZE, SIZE)
    if (entries.length === 0) {
      ctx.fillStyle = '#e2e8f0'
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#94a3b8'
      ctx.font = '16px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('请先填写选项', cx, cy)
      return
    }
    let start = rotation
    entries.forEach((item, index) => {
      const span = (item.weight / total) * Math.PI * 2
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, radius, start, start + span)
      ctx.closePath()
      ctx.fillStyle = COLORS[index % COLORS.length]
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(start + span / 2)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      const label = item.label.length > 8 ? item.label.slice(0, 8) + '…' : item.label
      ctx.fillText(label, radius - 18, 0)
      ctx.restore()
      start += span
    })
    ctx.beginPath()
    ctx.arc(cx, cy, 26, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = '#cbd5e1'
    ctx.stroke()
    ctx.fillStyle = '#334155'
    ctx.font = 'bold 15px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('抽', cx, cy)
    ctx.beginPath()
    ctx.moveTo(cx - 12, 6)
    ctx.lineTo(cx + 12, 6)
    ctx.lineTo(cx, 34)
    ctx.closePath()
    ctx.fillStyle = '#ef4444'
    ctx.fill()
  }

  useEffect(() => {
    draw(rotationRef.current)
  })

  const spin = () => {
    if (spinning || entries.length === 0) return
    setSpinning(true)
    setResult('')
    const total = entries.reduce((sum, item) => sum + item.weight, 0)
    let ticket = Math.random() * total
    let winner = entries.length - 1
    for (let i = 0; i < entries.length; i += 1) {
      ticket -= entries[i].weight
      if (ticket <= 0) {
        winner = i
        break
      }
    }
    let acc = 0
    for (let i = 0; i < winner; i += 1) acc += entries[i].weight
    const centerRatio = (acc + entries[winner].weight / 2) / total
    const target = -Math.PI / 2 - centerRatio * Math.PI * 2
    const current = rotationRef.current
    const turns = Math.PI * 2 * (4 + Math.floor(Math.random() * 3))
    const from = current
    const to = target + turns + Math.floor((current - target) / (Math.PI * 2)) * Math.PI * 2
    const duration = 3600
    const startTime = performance.now()
    const ease = (t: number) => 1 - Math.pow(1 - t, 3)
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      rotationRef.current = from + (to - from) * ease(t)
      draw(rotationRef.current)
      if (t < 1) {
        window.requestAnimationFrame(step)
        return
      }
      rotationRef.current = ((to % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
      setSpinning(false)
      setResult(entries[winner].label)
      setHistory((prev) => [entries[winner].label, ...prev].slice(0, 20))
      if (removeWinner === 'on') {
        setText(entries.filter((_, index) => index !== winner).map((item) => item.label + (item.weight !== 1 ? ',' + item.weight : '')).join('\n'))
      }
    }
    window.requestAnimationFrame(step)
  }

  return (
    <ToolLayout description="抽奖转盘：名字一行一个，可用「名称,权重」设置概率，转动后随机出结果并记录历史">
      <Panel title="选项">
        <TextBox value={text} onChange={setText} rows={7} placeholder={'一行一个选项，例如：\n一等奖,1\n二等奖,3'} />
        <div className="row" style={{ gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button onClick={spin} disabled={spinning}>{spinning ? '转动中…' : '开始抽奖'}</Button>
          <Button variant="ghost" onClick={() => setRemoveWinner(removeWinner === 'on' ? 'off' : 'on')}>{removeWinner === 'on' ? '抽中后移除：开' : '抽中后移除：关'}</Button>
          <span className="chip">{entries.length} 个选项</span>
          <span className="chip">权重合计 {entries.reduce((sum, item) => sum + item.weight, 0)}</span>
        </div>
      </Panel>

      <Panel title="转盘">
        <div className="row" style={{ gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
          <canvas ref={canvasRef} width={SIZE} height={SIZE} style={{ width: 340, height: 340 }} />
          <div className="stack" style={{ gap: 10, minWidth: 200 }}>
            <div className="mono" style={{ fontSize: 30, fontWeight: 700, color: result ? 'var(--accent)' : 'var(--text-muted)' }}>{result || '等待抽奖'}</div>
            <div className="stack" style={{ gap: 4 }}>
              <span className="faint" style={{ fontSize: 12.5 }}>历史记录</span>
              {history.length === 0 && <span className="faint" style={{ fontSize: 12.5 }}>暂无</span>}
              {history.map((item, index) => (
                <span key={item + index} style={{ fontSize: 12.5 }}>{index + 1}. {item}</span>
              ))}
            </div>
          </div>
        </div>
      </Panel>
    </ToolLayout>
  )
}
