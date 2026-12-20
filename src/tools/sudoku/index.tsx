import { useCallback, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Select } from '../../shared/components/Controls'

type Board = number[] // 长度 81，0 表示空格

const EMPTY: Board = new Array(81).fill(0)

function canPlace(board: Board, index: number, value: number): boolean {
  const row = Math.floor(index / 9)
  const col = index % 9
  for (let i = 0; i < 9; i += 1) {
    if (board[row * 9 + i] === value) return false
    if (board[i * 9 + col] === value) return false
  }
  const boxRow = Math.floor(row / 3) * 3
  const boxCol = Math.floor(col / 3) * 3
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      if (board[(boxRow + r) * 9 + boxCol + c] === value) return false
    }
  }
  return true
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function fill(board: Board): boolean {
  const index = board.indexOf(0)
  if (index < 0) return true
  for (const value of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (!canPlace(board, index, value)) continue
    board[index] = value
    if (fill(board)) return true
    board[index] = 0
  }
  return false
}

function solve(input: Board): Board | null {
  const board = [...input]
  const step = (): boolean => {
    let bestIndex = -1
    let bestOptions: number[] = []
    for (let i = 0; i < 81; i += 1) {
      if (board[i] !== 0) continue
      const options: number[] = []
      for (let value = 1; value <= 9; value += 1) {
        if (canPlace(board, i, value)) options.push(value)
      }
      if (options.length === 0) return false
      if (bestIndex < 0 || options.length < bestOptions.length) {
        bestIndex = i
        bestOptions = options
        if (options.length === 1) break
      }
    }
    if (bestIndex < 0) return true
    for (const value of bestOptions) {
      board[bestIndex] = value
      if (step()) return true
      board[bestIndex] = 0
    }
    return false
  }
  return step() ? board : null
}

function countSolutions(input: Board, limit = 2): number {
  const board = [...input]
  let found = 0
  const step = (): void => {
    if (found >= limit) return
    const index = board.indexOf(0)
    if (index < 0) {
      found += 1
      return
    }
    for (let value = 1; value <= 9; value += 1) {
      if (!canPlace(board, index, value)) continue
      board[index] = value
      step()
      board[index] = 0
      if (found >= limit) return
    }
  }
  step()
  return found
}

function makePuzzle(targetGivens: number): Board {
  const solution = new Array(81).fill(0)
  fill(solution)
  const puzzle = [...solution]
  const order = shuffle([...Array(81).keys()])
  let givens = 81
  for (const index of order) {
    if (givens <= targetGivens) break
    const backup = puzzle[index]
    puzzle[index] = 0
    if (countSolutions(puzzle, 2) !== 1) {
      puzzle[index] = backup
    } else {
      givens -= 1
    }
  }
  return puzzle
}

export default function SudokuTool() {
  const [board, setBoard] = useState<Board>(EMPTY)
  const [given, setGiven] = useState<boolean[]>(new Array(81).fill(false))
  const [difficulty, setDifficulty] = useState('46')
  const [message, setMessage] = useState('点「生成题目」开始，也可以直接在格子里输入自己的题')

  const conflicts = useMemo(() => {
    const bad = new Set<number>()
    for (let i = 0; i < 81; i += 1) {
      const value = board[i]
      if (!value) continue
      const row = Math.floor(i / 9)
      const col = i % 9
      for (let k = 0; k < 9; k += 1) {
        const rowIndex = row * 9 + k
        const colIndex = k * 9 + col
        if (rowIndex !== i && board[rowIndex] === value) {
          bad.add(i)
          bad.add(rowIndex)
        }
        if (colIndex !== i && board[colIndex] === value) {
          bad.add(i)
          bad.add(colIndex)
        }
      }
      const boxRow = Math.floor(row / 3) * 3
      const boxCol = Math.floor(col / 3) * 3
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          const index = (boxRow + r) * 9 + boxCol + c
          if (index !== i && board[index] === value) {
            bad.add(i)
            bad.add(index)
          }
        }
      }
    }
    return bad
  }, [board])

  const filled = useMemo(() => board.filter((value) => value !== 0).length, [board])

  const generate = useCallback(() => {
    const givens = Math.max(28, Math.min(60, Number(difficulty) || 46))
    const puzzle = makePuzzle(givens)
    setBoard(puzzle)
    setGiven(puzzle.map((value) => value !== 0))
    setMessage(`已生成 ${puzzle.filter((value) => value !== 0).length} 个提示数，解唯一`)
  }, [difficulty])

  const solveNow = () => {
    if (conflicts.size > 0) {
      setMessage('盘面已有冲突，先修掉红格子再求解')
      return
    }
    const solved = solve(board)
    if (!solved) {
      setMessage('这个盘面无解，检查一下输入')
      return
    }
    setBoard(solved)
    setMessage('已求出解')
  }

  const hint = () => {
    const solved = solve(board)
    if (!solved) {
      setMessage('当前盘面无解，没法给提示')
      return
    }
    const emptyIndexes = board.map((value, index) => (value === 0 ? index : -1)).filter((index) => index >= 0)
    if (emptyIndexes.length === 0) {
      setMessage('盘面已经填满了')
      return
    }
    const index = emptyIndexes[Math.floor(Math.random() * emptyIndexes.length)]
    const next = [...board]
    next[index] = solved[index]
    const nextGiven = [...given]
    nextGiven[index] = true
    setBoard(next)
    setGiven(nextGiven)
    setMessage(`已填入第 ${Math.floor(index / 9) + 1} 行第 ${(index % 9) + 1} 列`)
  }

  const update = (index: number, raw: string) => {
    const digit = raw.replace(/[^1-9]/g, '').slice(-1)
    const next = [...board]
    next[index] = digit ? Number(digit) : 0
    setBoard(next)
  }

  const check = () => {
    if (filled < 81) {
      setMessage(`还差 ${81 - filled} 格没填`)
      return
    }
    setMessage(conflicts.size === 0 ? '全部正确，完成！' : '有重复数字，红格子需要改')
  }

  return (
    <ToolLayout
      title="数独生成与求解"
      description="生成保证唯一解的题目，也可以把自己的题贴进来求解；实时标红行列宫冲突"
    >
      <Panel title="题目">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="提示数" inline hint="越少越难，28 以下可能无解或过多解">
            <Select
              value={difficulty}
              onChange={setDifficulty}
              options={[
                { value: '50', label: '简单（50 提示）' },
                { value: '46', label: '中等（46 提示）' },
                { value: '38', label: '困难（38 提示）' },
                { value: '32', label: '专家（32 提示）' },
              ]}
            />
          </Field>
          <Button onClick={generate}>生成题目</Button>
          <Button variant="ghost" onClick={solveNow}>求解</Button>
          <Button variant="ghost" onClick={hint}>给一个提示</Button>
          <Button variant="ghost" onClick={check}>检查</Button>
          <Button
            variant="danger"
            onClick={() => {
              setBoard(EMPTY)
              setGiven(new Array(81).fill(false))
              setMessage('已清空，可以直接输入自己的题目')
            }}
          >
            清空
          </Button>
        </div>
      </Panel>

      <Panel title="盘面" action={<span className="chip">{filled}/81</span>}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
            maxWidth: 468,
            margin: '0 auto',
            border: '2px solid var(--text-muted)',
            borderRadius: 'var(--radius-sm)',
            overflow: 'hidden',
          }}
        >
          {board.map((value, index) => {
            const row = Math.floor(index / 9)
            const col = index % 9
            const bad = conflicts.has(index)
            return (
              <input
                key={index}
                value={value === 0 ? '' : String(value)}
                onChange={(event) => update(index, event.target.value)}
                inputMode="numeric"
                aria-label={`第 ${row + 1} 行第 ${col + 1} 列`}
                style={{
                  aspectRatio: '1 / 1',
                  width: '100%',
                  border: 'none',
                  borderRight: (col + 1) % 3 === 0 && col !== 8 ? '2px solid var(--text-muted)' : '1px solid var(--border)',
                  borderBottom: (row + 1) % 3 === 0 && row !== 8 ? '2px solid var(--text-muted)' : '1px solid var(--border)',
                  background: bad ? 'var(--danger-soft)' : given[index] ? 'var(--surface-2)' : 'var(--surface)',
                  color: bad ? 'var(--danger)' : given[index] ? 'var(--text)' : 'var(--accent)',
                  fontWeight: given[index] ? 600 : 400,
                  fontSize: 18,
                  textAlign: 'center',
                  outline: 'none',
                  padding: 0,
                }}
              />
            )
          })}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 10, textAlign: 'center', lineHeight: 1.7 }}>
          {message}
          {conflicts.size > 0 && `（${conflicts.size} 个格子有重复）`}
        </div>
      </Panel>

      <Panel title="规则与技巧">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>每行、每列、每个 3×3 宫内 1–9 各出现一次。</li>
          <li>唯一的逻辑解法就够了：先找「某格只剩一个候选数」，再找「某数在某行只能放一处」。</li>
          <li>生成题目时逐个挖洞并验证唯一解，所以提示数越少生成越慢，专家级可能要一两秒。</li>
          <li>结构良好的题目不需要猜；如果解到一半必须试探，多半是题目本身有多解。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
