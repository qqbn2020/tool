import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

const LEVELS: string[][] = [
  [
    '#######',
    '#     #',
    '# .$@ #',
    '#     #',
    '#######',
  ],
  [
    '########',
    '#      #',
    '# @$ . #',
    '#      #',
    '########',
  ],
  [
    '##########',
    '#        #',
    '#  @     #',
    '#  $  .  #',
    '#        #',
    '#        #',
    '##########',
  ],
]

type Grid = string[][]

const parseLevel = (rows: string[]): Grid => rows.map((row) => row.split(''))

const findPlayer = (grid: Grid) => {
  for (let r = 0; r < grid.length; r += 1) {
    for (let c = 0; c < grid[r].length; c += 1) {
      if (grid[r][c] === '@' || grid[r][c] === '+') return { r, c }
    }
  }
  return { r: 0, c: 0 }
}

const isDone = (grid: Grid) => grid.every((row) => row.every((cell) => cell !== '$'))

export default function SokobanTool() {
  const [levelIndex, setLevelIndex] = useState(0)
  const [grid, setGrid] = useState<Grid>(() => parseLevel(LEVELS[0]))
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const dirs: Record<string, { dr: number; dc: number }> = {
        ArrowUp: { dr: -1, dc: 0 },
        ArrowDown: { dr: 1, dc: 0 },
        ArrowLeft: { dr: 0, dc: -1 },
        ArrowRight: { dr: 0, dc: 1 },
        w: { dr: -1, dc: 0 },
        s: { dr: 1, dc: 0 },
        a: { dr: 0, dc: -1 },
        d: { dr: 0, dc: 1 },
      }
      const dir = dirs[event.key]
      if (!dir) return
      event.preventDefault()
      setGrid((prev) => {
        if (isDone(prev)) return prev
        const player = findPlayer(prev)
        const next = prev.map((row) => row.slice())
        const nr = player.r + dir.dr
        const nc = player.c + dir.dc
        const target = next[nr]?.[nc]
        if (!target || target === '#') return prev
        if (target === '$' || target === '*') {
          const br = nr + dir.dr
          const bc = nc + dir.dc
          const beyond = next[br]?.[bc]
          if (!beyond || beyond === '#' || beyond === '$' || beyond === '*') return prev
          next[br][bc] = beyond === '.' ? '*' : '$'
          next[nr][nc] = target === '$' ? '@' : '+'
        } else {
          next[nr][nc] = target === '.' ? '+' : '@'
        }
        next[player.r][player.c] = prev[player.r][player.c] === '+' ? '.' : ' '
        setMoves((value) => value + 1)
        const finished = isDone(next)
        if (finished) setWon(true)
        return next
      })
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const load = (index: number) => {
    setLevelIndex(index)
    setGrid(parseLevel(LEVELS[index]))
    setMoves(0)
    setWon(false)
  }

  const CELL_MAP: Record<string, { char: string; bg: string }> = {
    '#': { char: '', bg: '#475569' },
    ' ': { char: '', bg: '#f1f5f9' },
    '.': { char: '·', bg: '#f1f5f9' },
    '$': { char: '📦', bg: '#f1f5f9' },
    '*': { char: '✅', bg: '#dcfce7' },
    '@': { char: '🙂', bg: '#f1f5f9' },
    '+': { char: '🙂', bg: '#dcfce7' },
  }

  return (
    <ToolLayout description="推箱子：方向键或 WASD 推箱子到目标点，步数与通关状态实时显示，内置多关">
      <Panel title="关卡">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {LEVELS.map((_, index) => (
            <Button key={index} variant={index === levelIndex ? 'primary' : 'ghost'} onClick={() => load(index)}>第 {index + 1} 关</Button>
          ))}
          <Button variant="ghost" onClick={() => load(levelIndex)}>重玩本关</Button>
          <span className="chip">步数 {moves}</span>
        </div>
        {won && <p style={{ marginTop: 10, fontSize: 14, color: 'var(--success)' }}>通关！用了 {moves} 步{levelIndex < LEVELS.length - 1 ? '，去下一关试试。' : '，全部关卡完成。'}</p>}
      </Panel>

      <Panel title="地图">
        <div style={{ display: 'inline-grid', gap: 2, background: 'var(--surface-2)', padding: 8, borderRadius: 10 }}>
          {grid.map((row, r) => (
            <div key={r} style={{ display: 'flex', gap: 2 }}>
              {row.map((cell, c) => {
                const info = CELL_MAP[cell] || CELL_MAP[' ']
                return (
                  <div
                    key={c}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 4,
                      background: info.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 18,
                      color: '#94a3b8',
                    }}
                  >
                    {info.char}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </Panel>
    </ToolLayout>
  )
}
