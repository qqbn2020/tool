import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented } from '../../shared/components/Controls'

const CELL = 20
const COLS = 20
const ROWS = 20
const SIZE = CELL * COLS

interface Point {
  x: number
  y: number
}

interface Game {
  snake: Point[]
  dir: Point
  queue: Point
  food: Point
  score: number
  over: boolean
}

const randomFood = (snake: Point[]): Point => {
  let point: Point = { x: 0, y: 0 }
  let guard = 0
  do {
    point = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }
    guard += 1
  } while (snake.some((item) => item.x === point.x && item.y === point.y) && guard < 500)
  return point
}

export default function SnakeTool() {
  const [speed, setSpeed] = useState<'slow' | 'normal' | 'fast'>('normal')
  const [running, setRunning] = useState(false)
  const [score, setScore] = useState(0)
  const [over, setOver] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gameRef = useRef<Game>({
    snake: [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }],
    dir: { x: 1, y: 0 },
    queue: { x: 1, y: 0 },
    food: { x: 14, y: 10 },
    score: 0,
    over: false,
  })

  const draw = () => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    const game = gameRef.current
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, SIZE, SIZE)
    ctx.strokeStyle = 'rgba(148,163,184,0.12)'
    ctx.lineWidth = 1
    for (let i = 0; i <= COLS; i += 1) {
      ctx.beginPath()
      ctx.moveTo(i * CELL, 0)
      ctx.lineTo(i * CELL, SIZE)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * CELL)
      ctx.lineTo(SIZE, i * CELL)
      ctx.stroke()
    }
    ctx.fillStyle = '#f87171'
    ctx.beginPath()
    ctx.arc(game.food.x * CELL + CELL / 2, game.food.y * CELL + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2)
    ctx.fill()
    game.snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#22d3ee' : '#0ea5e9'
      ctx.fillRect(segment.x * CELL + 1, segment.y * CELL + 1, CELL - 2, CELL - 2)
    })
  }

  const step = () => {
    const game = gameRef.current
    if (game.over) return
    game.dir = game.queue
    const head = { x: game.snake[0].x + game.dir.x, y: game.snake[0].y + game.dir.y }
    if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS) {
      game.over = true
      setOver(true)
      setRunning(false)
      return
    }
    if (game.snake.some((item) => item.x === head.x && item.y === head.y)) {
      game.over = true
      setOver(true)
      setRunning(false)
      return
    }
    game.snake.unshift(head)
    if (head.x === game.food.x && head.y === game.food.y) {
      game.score += 1
      setScore(game.score)
      game.food = randomFood(game.snake)
    } else {
      game.snake.pop()
    }
    draw()
  }

  useEffect(() => {
    draw()
  }, [])

  useEffect(() => {
    if (!running) return
    const interval = speed === 'slow' ? 180 : speed === 'fast' ? 80 : 120
    const timer = window.setInterval(step, interval)
    return () => window.clearInterval(timer)
  }, [running, speed])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const game = gameRef.current
      const dirs: Record<string, Point> = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        w: { x: 0, y: -1 },
        s: { x: 0, y: 1 },
        a: { x: -1, y: 0 },
        d: { x: 1, y: 0 },
      }
      const next = dirs[event.key]
      if (!next) return
      event.preventDefault()
      if (next.x === -game.dir.x && next.y === -game.dir.y) return
      game.queue = next
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const reset = () => {
    gameRef.current = {
      snake: [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }],
      dir: { x: 1, y: 0 },
      queue: { x: 1, y: 0 },
      food: { x: 14, y: 10 },
      score: 0,
      over: false,
    }
    setScore(0)
    setOver(false)
    setRunning(false)
    draw()
  }

  return (
    <ToolLayout description="经典贪吃蛇：方向键或 WASD 控制，吃满食物变长，撞墙撞自己结束，三档速度可选">
      <Panel title="状态">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="chip">得分 {score}</span>
          <Segmented value={speed} onChange={(value) => setSpeed(value)} options={[{ value: 'slow', label: '慢' }, { value: 'normal', label: '正常' }, { value: 'fast', label: '快' }]} />
          <Button onClick={() => setRunning((value) => !value)}>{running ? '暂停' : over ? '已结束' : '开始'}</Button>
          <Button variant="ghost" onClick={reset}>重开</Button>
        </div>
        {over && <p style={{ marginTop: 10, fontSize: 14, color: 'var(--danger)' }}>游戏结束，得分 {score}。点「重开」再来一局。</p>}
      </Panel>

      <Panel title="游戏区">
        <canvas ref={canvasRef} width={SIZE} height={SIZE} style={{ width: '100%', maxWidth: 440, borderRadius: 12, display: 'block' }} />
      </Panel>
    </ToolLayout>
  )
}
