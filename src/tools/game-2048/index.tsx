import { useCallback, useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

type Grid = number[][]
const SIZE = 4

const emptyGrid = (): Grid => Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => 0))

const spawn = (grid: Grid): Grid => {
  const cells: { r: number; c: number }[] = []
  grid.forEach((row, r) => row.forEach((value, c) => { if (value === 0) cells.push({ r, c }) }))
  if (cells.length === 0) return grid
  const pick = cells[Math.floor(Math.random() * cells.length)]
  const next = grid.map((row) => row.slice())
  next[pick.r][pick.c] = Math.random() < 0.9 ? 2 : 4
  return next
}

const rotateCW = (grid: Grid): Grid => grid[0].map((_, c) => grid.map((row) => row[c]).reverse())

const mergeLeft = (grid: Grid): { grid: Grid; gained: number } => {
  let gained = 0
  const rows = grid.map((row) => {
    const values = row.filter((value) => value !== 0)
    const out: number[] = []
    for (let i = 0; i < values.length; i += 1) {
      if (values[i] === values[i + 1]) {
        const merged = values[i] * 2
        out.push(merged)
        gained += merged
        i += 1
      } else {
        out.push(values[i])
      }
    }
    while (out.length < SIZE) out.push(0)
    return out
  })
  return { grid: rows, gained }
}

const move = (grid: Grid, dir: 'left' | 'up' | 'right' | 'down') => {
  const times = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3
  let g = grid
  for (let i = 0; i < times; i += 1) g = rotateCW(g)
  const result = mergeLeft(g)
  g = result.grid
  for (let i = 0; i < 4 - times; i += 1) g = rotateCW(g)
  return { grid: g, gained: result.gained }
}

const canMove = (grid: Grid): boolean => {
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (grid[r][c] === 0) return true
      if (c + 1 < SIZE && grid[r][c] === grid[r][c + 1]) return true
      if (r + 1 < SIZE && grid[r][c] === grid[r + 1][c]) return true
    }
  }
  return false
}

const COLORS: Record<number, string> = {
  2: '#eee4da',
  4: '#ede0c8',
  8: '#f2b179',
  16: '#f59563',
  32: '#f67c5f',
  64: '#f65e3b',
  128: '#edcf72',
  256: '#edcc61',
  512: '#edc850',
  1024: '#edc53f',
  2048: '#edc22e',
}

export default function Game2048Tool() {
  const [grid, setGrid] = useState<Grid>(() => spawn(spawn(emptyGrid())))
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(0)
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing')

  const reset = () => {
    setGrid(spawn(spawn(emptyGrid())))
    setScore(0)
    setStatus('playing')
  }

  const apply = useCallback((dir: 'left' | 'up' | 'right' | 'down') => {
    setStatus((current) => (current === 'lost' ? current : current))
    setGrid((prev) => {
      const result = move(prev, dir)
      const changed = JSON.stringify(result.grid) !== JSON.stringify(prev)
      if (!changed) return prev
      let next = spawn(result.grid)
      setScore((value) => {
        const total = value + result.gained
        setBest((b) => (total > b ? total : b))
        return total
      })
      if (next.flat().includes(2048)) setStatus('won')
      else if (!canMove(next)) setStatus('lost')
      return next
    })
  }, [])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const map: Record<string, 'left' | 'up' | 'right' | 'down'> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        a: 'left',
        d: 'right',
        w: 'up',
        s: 'down',
      }
      const dir = map[event.key]
      if (!dir) return
      event.preventDefault()
      apply(dir)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [apply])

  return (
    <ToolLayout description="经典 2048：方向键或 WASD 合并数字，凑出 2048 方块，分数与最高分实时记录">
      <Panel title="分数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="chip">当前 {score}</span>
          <span className="chip">最高 {best}</span>
          <Button onClick={reset}>重新开始</Button>
          <span className="faint" style={{ fontSize: 12.5 }}>方向键 / WASD 控制</span>
        </div>
        {status !== 'playing' && (
          <p style={{ marginTop: 10, fontSize: 14, color: status === 'won' ? 'var(--success)' : 'var(--danger)' }}>
            {status === 'won' ? '恭喜合成 2048！可以继续挑战更高分。' : '没有可以移动的方块了，点「重新开始」再来一局。'}
          </p>
        )}
      </Panel>

      <Panel title="棋盘">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, background: '#bbada0', padding: 10, borderRadius: 12, maxWidth: 420 }}>
          {grid.map((row, r) =>
            row.map((value, c) => (
              <div
                key={r + '-' + c}
                style={{
                  aspectRatio: '1 / 1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 8,
                  background: value === 0 ? 'rgba(238,228,218,0.35)' : COLORS[value] || '#3c3a32',
                  color: value > 4 ? '#f9f6f2' : '#776e65',
                  fontSize: value >= 1024 ? 26 : value >= 128 ? 30 : 34,
                  fontWeight: 700,
                }}
              >
                {value === 0 ? '' : value}
              </div>
            )),
          )}
        </div>
      </Panel>
    </ToolLayout>
  )
}
