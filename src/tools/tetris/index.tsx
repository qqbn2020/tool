import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

const COLS = 10
const ROWS = 20
const CELL = 24

const SHAPES: { cells: number[][]; color: string }[] = [
  { cells: [[1, 1, 1, 1]], color: '#22d3ee' },
  { cells: [[1, 1], [1, 1]], color: '#facc15' },
  { cells: [[0, 1, 0], [1, 1, 1]], color: '#a855f7' },
  { cells: [[0, 1, 1], [1, 1, 0]], color: '#22c55e' },
  { cells: [[1, 1, 0], [0, 1, 1]], color: '#ef4444' },
  { cells: [[1, 0, 0], [1, 1, 1]], color: '#3b82f6' },
  { cells: [[0, 0, 1], [1, 1, 1]], color: '#f97316' },
]

interface Piece {
  cells: number[][]
  color: string
  x: number
  y: number
}

const emptyBoard = (): (string | null)[][] => Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null))

const rotate = (cells: number[][]): number[][] => cells[0].map((_, c) => cells.map((row) => row[c]).reverse())

export default function TetrisTool() {
  const [, setTick] = useState(0)
  const [score, setScore] = useState(0)
  const [lines, setLines] = useState(0)
  const [running, setRunning] = useState(false)
  const [over, setOver] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const boardRef = useRef<(string | null)[][]>(emptyBoard())
  const pieceRef = useRef<Piece | null>(null)

  const spawn = () => {
    const preset = SHAPES[Math.floor(Math.random() * SHAPES.length)]
    const piece: Piece = { cells: preset.cells.map((row) => row.slice()), color: preset.color, x: Math.floor((COLS - preset.cells[0].length) / 2), y: 0 }
    pieceRef.current = piece
    if (collide(piece.cells, piece.x, piece.y)) {
      setOver(true)
      setRunning(false)
    }
  }

  const collide = (cells: number[][], x: number, y: number) => {
    for (let r = 0; r < cells.length; r += 1) {
      for (let c = 0; c < cells[r].length; c += 1) {
        if (!cells[r][c]) continue
        const nr = y + r
        const nc = x + c
        if (nc < 0 || nc >= COLS || nr >= ROWS) return true
        if (nr >= 0 && boardRef.current[nr][nc]) return true
      }
    }
    return false
  }

  const draw = () => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    ctx.fillStyle = '#0b1220'
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL)
    ctx.strokeStyle = 'rgba(148,163,184,0.1)'
    for (let i = 0; i <= COLS; i += 1) {
      ctx.beginPath()
      ctx.moveTo(i * CELL, 0)
      ctx.lineTo(i * CELL, ROWS * CELL)
      ctx.stroke()
    }
    for (let i = 0; i <= ROWS; i += 1) {
      ctx.beginPath()
      ctx.moveTo(0, i * CELL)
      ctx.lineTo(COLS * CELL, i * CELL)
      ctx.stroke()
    }
    boardRef.current.forEach((row, r) => {
      row.forEach((color, c) => {
        if (!color) return
        ctx.fillStyle = color
        ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2)
      })
    })
    const piece = pieceRef.current
    if (piece) {
      piece.cells.forEach((row, r) => {
        row.forEach((value, c) => {
          if (!value) return
          const y = piece.y + r
          if (y < 0) return
          ctx.fillStyle = piece.color
          ctx.fillRect((piece.x + c) * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2)
        })
      })
    }
  }

  const lock = () => {
    const piece = pieceRef.current
    if (!piece) return
    piece.cells.forEach((row, r) => {
      row.forEach((value, c) => {
        if (!value) return
        const y = piece.y + r
        if (y >= 0 && y < ROWS) boardRef.current[y][piece.x + c] = piece.color
      })
    })
    let cleared = 0
    boardRef.current = boardRef.current.filter((row) => {
      if (row.every((cell) => cell)) {
        cleared += 1
        return false
      }
      return true
    })
    while (boardRef.current.length < ROWS) boardRef.current.unshift(Array.from({ length: COLS }, () => null))
    if (cleared > 0) {
      const bonus = [0, 100, 300, 500, 800][cleared] || 800
      setScore((value) => value + bonus)
      setLines((value) => value + cleared)
    }
    spawn()
    draw()
    setTick((value) => value + 1)
  }

  const step = () => {
    const piece = pieceRef.current
    if (!piece || over) return
    if (!collide(piece.cells, piece.x, piece.y + 1)) {
      piece.y += 1
      draw()
      return
    }
    lock()
  }

  useEffect(() => {
    spawn()
    draw()
  }, [])

  useEffect(() => {
    if (!running || over) return
    const timer = window.setInterval(step, 480)
    return () => window.clearInterval(timer)
  }, [running, over])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const piece = pieceRef.current
      if (!piece) return
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault()
      if (event.key === 'ArrowLeft' && !collide(piece.cells, piece.x - 1, piece.y)) piece.x -= 1
      else if (event.key === 'ArrowRight' && !collide(piece.cells, piece.x + 1, piece.y)) piece.x += 1
      else if (event.key === 'ArrowDown' && !collide(piece.cells, piece.x, piece.y + 1)) piece.y += 1
      else if (event.key === 'ArrowUp') {
        const next = rotate(piece.cells)
        if (!collide(next, piece.x, piece.y)) piece.cells = next
      } else if (event.key === ' ') {
        while (!collide(piece.cells, piece.x, piece.y + 1)) piece.y += 1
        lock()
      }
      draw()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [over])

  const reset = () => {
    boardRef.current = emptyBoard()
    setScore(0)
    setLines(0)
    setOver(false)
    setRunning(false)
    spawn()
    draw()
    setTick((value) => value + 1)
  }

  return (
    <ToolLayout description="经典俄罗斯方块：左右移动、上键旋转、空格瞬降，消行计分，纯键盘操作">
      <Panel title="状态">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="chip">得分 {score}</span>
          <span className="chip">消行 {lines}</span>
          <Button onClick={() => setRunning((value) => !value)}>{running ? '暂停' : '开始'}</Button>
          <Button variant="ghost" onClick={reset}>重开</Button>
          <span className="faint" style={{ fontSize: 12.5 }}>← → 移动 · ↑ 旋转 · ↓ 加速 · 空格 瞬降</span>
        </div>
        {over && <p style={{ marginTop: 10, fontSize: 14, color: 'var(--danger)' }}>方块堆到顶了，得分 {score}。点「重开」再来一局。</p>}
      </Panel>

      <Panel title="游戏区">
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} style={{ width: '100%', maxWidth: 300, borderRadius: 10, display: 'block' }} />
      </Panel>
    </ToolLayout>
  )
}
