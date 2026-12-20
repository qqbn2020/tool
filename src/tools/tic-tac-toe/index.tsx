import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

type Cell = '' | 'X' | 'O'
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

const winnerOf = (board: Cell[]): Cell | 'draw' | '' => {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  }
  return board.every(c => c !== '') ? 'draw' : ''
}

const minimax = (board: Cell[], me: Cell, turn: Cell): number => {
  const w = winnerOf(board)
  if (w === me) return 10
  if (w === 'draw') return 0
  if (w !== '') return -10
  const scores: number[] = []
  for (let i = 0; i < 9; i++) {
    if (board[i] !== '') continue
    const next = board.slice()
    next[i] = turn
    const opponent: Cell = turn === 'X' ? 'O' : 'X'
    scores.push(minimax(next, me, opponent))
  }
  if (turn === me) return Math.max(...scores)
  return Math.min(...scores)
}

const bestMove = (board: Cell[], me: Cell): number => {
  const opponent: Cell = me === 'X' ? 'O' : 'X'
  let bestScore = -Infinity
  let best = -1
  for (let i = 0; i < 9; i++) {
    if (board[i] !== '') continue
    const next = board.slice()
    next[i] = me
    const score = minimax(next, me, opponent)
    if (score > bestScore) {
      bestScore = score
      best = i
    }
  }
  return best
}

export default function TicTacToeTool() {
  const [board, setBoard] = useState<Cell[]>(Array<Cell>(9).fill(''))
  const [stats, setStats] = useState({ win: 0, lose: 0, draw: 0 })
  const [lastAi, setLastAi] = useState(-1)

  const state = useMemo(() => {
    const w = winnerOf(board)
    const aiTurn = board.filter(c => c !== '').length % 2 === 1 && w === ''
    return { winner: w, aiTurn, free: board.filter(c => c === '').length }
  }, [board])

  const play = (i: number) => {
    if (board[i] !== '' || state.winner !== '' || state.aiTurn) return
    const next = board.slice()
    next[i] = 'X'
    let w = winnerOf(next)
    if (w === '') {
      const ai = bestMove(next, 'O')
      if (ai >= 0) {
        next[ai] = 'O'
        setLastAi(ai)
      }
      w = winnerOf(next)
    } else {
      setLastAi(-1)
    }
    setBoard(next)
    if (w === 'X') setStats(s => ({ ...s, win: s.win + 1 }))
    else if (w === 'O') setStats(s => ({ ...s, lose: s.lose + 1 }))
    else if (w === 'draw') setStats(s => ({ ...s, draw: s.draw + 1 }))
  }

  const reset = () => {
    setBoard(Array<Cell>(9).fill(''))
    setLastAi(-1)
  }

  const status = state.winner === 'X'
    ? '你赢了！'
    : state.winner === 'O'
      ? '电脑赢了'
      : state.winner === 'draw'
        ? '平局'
        : '轮到你了（你执 X）'

  return (
    <ToolLayout
      title="井字棋对战"
      description="与使用极小化极大（Minimax）最优策略的电脑对弈，理论上你最多只能打平。"
    >
      <Panel title="对战">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <span className="chip chip-ok">{stats.win} 胜</span>
          <span className="chip">{stats.draw} 平</span>
          <span className="chip">{stats.lose} 负</span>
          <span className="chip mono">{status}</span>
          <Button onClick={reset} variant="ghost">重开一局</Button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 88px)', gap: 8, marginTop: 16 }}>
          {board.map((c, i) => (
            <button
              key={i}
              onClick={() => play(i)}
              style={{
                width: 88,
                height: 88,
                fontSize: 34,
                fontWeight: 700,
                borderRadius: 'var(--radius-sm)',
                border: i === lastAi ? '2px solid var(--accent)' : '1px solid var(--border)',
                background: c === 'X' ? 'var(--surface-3)' : 'var(--surface-2)',
                color: c === 'O' ? 'var(--danger)' : 'var(--text)',
                cursor: c === '' && state.winner === '' ? 'pointer' : 'default',
              }}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="faint" style={{ marginTop: 12, fontSize: 13 }}>
          电脑使用完整深度搜索，永不失误；高亮框为电脑最后落子位置。棋盘状态仅保存在当前页面。
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>3×3 井字棋在双方都不失误的情况下必定平局，这是可被完全穷举求解的游戏。</li>
          <li>想赢的关键不是抢中间，而是制造「双威胁」——同时形成两条可成三的线。</li>
          <li>Minimax 对每个空位递归评估到底，人类一方为最小化分支、电脑为最大化分支。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
