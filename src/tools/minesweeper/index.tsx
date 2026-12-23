import { useCallback, useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented } from '../../shared/components/Controls'

interface Cell {
  mine: boolean
  open: boolean
  flag: boolean
  near: number
}

type Level = 'easy' | 'mid' | 'hard'

const LEVELS: Record<Level, { rows: number; cols: number; mines: number; label: string }> = {
  easy: { rows: 9, cols: 9, mines: 10, label: '初级 9×9' },
  mid: { rows: 12, cols: 12, mines: 24, label: '中级 12×12' },
  hard: { rows: 16, cols: 16, mines: 50, label: '高级 16×16' },
}

const build = (rows: number, cols: number, mines: number): Cell[][] => {
  const grid: Cell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, open: false, flag: false, near: 0 })),
  )
  let placed = 0
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows)
    const c = Math.floor(Math.random() * cols)
    if (grid[r][c].mine) continue
    grid[r][c].mine = true
    placed += 1
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c].mine) continue
      let count = 0
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const nr = r + dr
          const nc = c + dc
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue
          if (grid[nr][nc].mine) count += 1
        }
      }
      grid[r][c].near = count
    }
  }
  return grid
}

const NUM_COLORS = ['', '#2563eb', '#16a34a', '#dc2626', '#7c3aed', '#b45309', '#0891b2', '#334155', '#475569']

export default function MinesweeperTool() {
  const [level, setLevel] = useState<Level>('easy')
  const [grid, setGrid] = useState<Cell[][]>(() => build(9, 9, 10))
  const [status, setStatus] = useState<'playing' | 'lost' | 'won'>('playing')
  const [seconds, setSeconds] = useState(0)
  const [started, setStarted] = useState(false)

  const config = LEVELS[level]

  const reset = (nextLevel: Level = level) => {
    const preset = LEVELS[nextLevel]
    setGrid(build(preset.rows, preset.cols, preset.mines))
    setStatus('playing')
    setSeconds(0)
    setStarted(false)
  }

  useEffect(() => {
    if (!started || status !== 'playing') return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [started, status])

  const openCell = useCallback((row: number, col: number) => {
    setGrid((prev) => {
      if (status !== 'playing') return prev
      const next = prev.map((line) => line.map((cell) => ({ ...cell })))
      const target = next[row][col]
      if (target.flag || target.open) return prev
      setStarted(true)
      if (target.mine) {
        next.forEach((line) => line.forEach((cell) => { if (cell.mine) cell.open = true }))
        setStatus('lost')
        return next
      }
      const stack: { r: number; c: number }[] = [{ r: row, c: col }]
      while (stack.length > 0) {
        const current = stack.pop()
        if (!current) break
        const cell = next[current.r]?.[current.c]
        if (!cell || cell.open || cell.flag || cell.mine) continue
        cell.open = true
        if (cell.near === 0) {
          for (let dr = -1; dr <= 1; dr += 1) {
            for (let dc = -1; dc <= 1; dc += 1) {
              const nr = current.r + dr
              const nc = current.c + dc
              if (nr < 0 || nc < 0 || nr >= next.length || nc >= next[0].length) continue
              if (!next[nr][nc].open) stack.push({ r: nr, c: nc })
            }
          }
        }
      }
      const remaining = next.flat().filter((cell) => !cell.open && !cell.mine).length
      if (remaining === 0) setStatus('won')
      return next
    })
  }, [status])

  const toggleFlag = (row: number, col: number) => {
    if (status !== 'playing') return
    setGrid((prev) => {
      const next = prev.map((line) => line.map((cell) => ({ ...cell })))
      const cell = next[row][col]
      if (cell.open) return prev
      cell.flag = !cell.flag
      return next
    })
  }

  const flags = grid.flat().filter((cell) => cell.flag).length

  return (
    <ToolLayout description="经典扫雷：左键翻开、右键插旗，三档难度，计时与剩余雷数实时显示">
      <Panel title="状态">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented
            value={level}
            onChange={(value) => { setLevel(value); reset(value) }}
            options={[{ value: 'easy', label: LEVELS.easy.label }, { value: 'mid', label: LEVELS.mid.label }, { value: 'hard', label: LEVELS.hard.label }]}
          />
          <span className="chip">剩余雷 {config.mines - flags}</span>
          <span className="chip">用时 {seconds}s</span>
          <Button onClick={() => reset()}>重开</Button>
        </div>
        {status !== 'playing' && (
          <p style={{ marginTop: 10, fontSize: 14, color: status === 'won' ? 'var(--success)' : 'var(--danger)' }}>
            {status === 'won' ? '全部安全格已翻开，通关！' : '踩到雷了，点「重开」再来一局。'}
          </p>
        )}
      </Panel>

      <Panel title="雷区">
        <div
          style={{ display: 'grid', gridTemplateColumns: 'repeat(' + config.cols + ', 1fr)', gap: 2, maxWidth: Math.min(640, config.cols * 38) }}
          onContextMenu={(event) => event.preventDefault()}
        >
          {grid.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={r + '-' + c}
                type="button"
                onClick={() => openCell(r, c)}
                onContextMenu={(event) => { event.preventDefault(); toggleFlag(r, c) }}
                style={{
                  aspectRatio: '1 / 1',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: config.cols > 12 ? 12 : 15,
                  fontWeight: 700,
                  background: cell.open ? (cell.mine ? '#fecaca' : 'var(--surface-2)') : '#cbd5e1',
                  color: NUM_COLORS[cell.near] || '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {cell.open ? (cell.mine ? '💥' : cell.near > 0 ? cell.near : '') : cell.flag ? '🚩' : ''}
              </button>
            )),
          )}
        </div>
      </Panel>
    </ToolLayout>
  )
}
