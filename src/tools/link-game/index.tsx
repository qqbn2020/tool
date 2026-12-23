import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

const ROWS = 8
const COLS = 10
const SYMBOLS = ['🍎', '🍌', '🍇', '🍉', '🍓', '🍒', '🍑', '🥝', '🍍', '🥥']

type Grid = number[][]

const build = (): Grid => {
  const pool: number[] = []
  for (let s = 0; s < SYMBOLS.length; s += 1) {
    for (let n = 0; n < (ROWS * COLS) / SYMBOLS.length; n += 1) pool.push(s)
  }
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const grid: Grid = []
  for (let r = 0; r < ROWS; r += 1) grid.push(pool.slice(r * COLS, (r + 1) * COLS))
  return grid
}

interface Point {
  r: number
  c: number
}

export default function LinkGameTool() {
  const [grid, setGrid] = useState<Grid>(build)
  const [selected, setSelected] = useState<Point | null>(null)
  const [score, setScore] = useState(0)
  const [message, setMessage] = useState('点击两个相同的图案消除，连接路径最多拐两次弯')

  const emptyAt = (g: Grid, r: number, c: number) => (r < 0 || c < 0 || r >= ROWS || c >= COLS ? true : g[r][c] === -1)

  const clearH = (g: Grid, r: number, c1: number, c2: number) => {
    const from = Math.min(c1, c2)
    const to = Math.max(c1, c2)
    for (let c = from + 1; c < to; c += 1) {
      if (!emptyAt(g, r, c)) return false
    }
    return true
  }

  const clearV = (g: Grid, c: number, r1: number, r2: number) => {
    const from = Math.min(r1, r2)
    const to = Math.max(r1, r2)
    for (let r = from + 1; r < to; r += 1) {
      if (!emptyAt(g, r, c)) return false
    }
    return true
  }

  const connect = (g: Grid, a: Point, b: Point) => {
    if (a.r === b.r && clearH(g, a.r, a.c, b.c)) return true
    if (a.c === b.c && clearV(g, a.c, a.r, b.r)) return true
    if (emptyAt(g, a.r, b.c) && clearH(g, a.r, a.c, b.c) && clearV(g, b.c, a.r, b.r)) return true
    if (emptyAt(g, b.r, a.c) && clearV(g, a.c, a.r, b.r) && clearH(g, b.r, a.c, b.c)) return true
    for (let r = -1; r <= ROWS; r += 1) {
      if (r === a.r || r === b.r) continue
      if (!emptyAt(g, r, a.c) || !emptyAt(g, r, b.c)) continue
      if (clearV(g, a.c, a.r, r) && clearH(g, r, a.c, b.c) && clearV(g, b.c, r, b.r)) return true
    }
    for (let c = -1; c <= COLS; c += 1) {
      if (c === a.c || c === b.c) continue
      if (!emptyAt(g, a.r, c) || !emptyAt(g, b.r, c)) continue
      if (clearH(g, a.r, a.c, c) && clearV(g, c, a.r, b.r) && clearH(g, b.r, c, b.c)) return true
    }
    return false
  }

  const click = (r: number, c: number) => {
    if (grid[r][c] === -1) return
    if (!selected) {
      setSelected({ r, c })
      return
    }
    if (selected.r === r && selected.c === c) {
      setSelected(null)
      return
    }
    if (grid[r][c] !== grid[selected.r][selected.c]) {
      setSelected({ r, c })
      setMessage('图案不同，重新选择')
      return
    }
    if (!connect(grid, selected, { r, c })) {
      setMessage('这两个图案之间的路径被挡住了，换个组合试试')
      setSelected({ r, c })
      return
    }
    const next = grid.map((row) => row.slice())
    next[selected.r][selected.c] = -1
    next[r][c] = -1
    setGrid(next)
    setSelected(null)
    setScore((value) => value + 10)
    const left = next.flat().filter((value) => value !== -1).length
    setMessage(left === 0 ? '全部消除，通关！' : '消除成功')
  }

  const reset = () => {
    setGrid(build())
    setSelected(null)
    setScore(0)
    setMessage('点击两个相同的图案消除，连接路径最多拐两次弯')
  }

  const shuffle = () => {
    const values = grid.flat().filter((value) => value !== -1)
    for (let i = values.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[values[i], values[j]] = [values[j], values[i]]
    }
    let index = 0
    const next = grid.map((row) => row.map((value) => (value === -1 ? -1 : values[index++])))
    setGrid(next)
    setSelected(null)
    setMessage('已重新打乱剩余图案')
  }

  return (
    <ToolLayout description="连连看：点两个相同图案，路径最多拐两次即可消除，支持重新打乱与重开">
      <Panel title="状态">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="chip">得分 {score}</span>
          <Button variant="ghost" onClick={shuffle}>重新打乱</Button>
          <Button onClick={reset}>重开</Button>
          <span className="faint" style={{ fontSize: 12.5 }}>{message}</span>
        </div>
      </Panel>

      <Panel title="棋盘">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + COLS + ', 1fr)', gap: 3, maxWidth: 620 }}>
          {grid.map((row, r) =>
            row.map((value, c) => {
              const active = selected !== null && selected.r === r && selected.c === c
              return (
                <button
                  key={r + '-' + c}
                  type="button"
                  onClick={() => click(r, c)}
                  style={{
                    aspectRatio: '1 / 1',
                    fontSize: 22,
                    borderRadius: 6,
                    border: active ? '2px solid var(--accent)' : '1px solid var(--border)',
                    background: value === -1 ? 'transparent' : 'var(--surface-2)',
                    cursor: value === -1 ? 'default' : 'pointer',
                    opacity: value === -1 ? 0 : 1,
                  }}
                >
                  {value === -1 ? '' : SYMBOLS[value]}
                </button>
              )
            }),
          )}
        </div>
      </Panel>
    </ToolLayout>
  )
}
