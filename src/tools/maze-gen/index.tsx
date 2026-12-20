import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

interface Maze {
  cells: boolean[][]
  width: number
  height: number
}

const buildMaze = (cols: number, rows: number, seed: number): Maze => {
  const rand = mulberry32(seed || 1)
  const width = cols * 2 + 1
  const height = rows * 2 + 1
  const cells: boolean[][] = Array.from({ length: height }, () => Array.from({ length: width }, () => true))
  const visited: boolean[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => false))
  const stack: [number, number][] = [[0, 0]]
  visited[0][0] = true
  cells[1][1] = false
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]
    const dirs: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].filter(([dx, dy]) => {
      const nx = x + dx
      const ny = y + dy
      return nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]
    }) as [number, number][]
    if (!dirs.length) {
      stack.pop()
      continue
    }
    const [dx, dy] = dirs[Math.floor(rand() * dirs.length)]
    const nx = x + dx
    const ny = y + dy
    visited[ny][nx] = true
    cells[ny * 2 + 1][nx * 2 + 1] = false
    cells[y * 2 + 1 + dy][x * 2 + 1 + dx] = false
    stack.push([nx, ny])
  }
  return { cells, width, height }
}

export default function MazeGenTool() {
  const [cols, setCols] = useState('10')
  const [rows, setRows] = useState('6')
  const [seed, setSeed] = useState('2026')
  const [style, setStyle] = useState<'block' | 'line'>('line')
  const toast = useToast()

  const maze = useMemo(() => {
    const c = Math.max(2, Math.min(30, Number(cols) || 10))
    const r = Math.max(2, Math.min(20, Number(rows) || 6))
    const s = Number(seed) || 1
    const built = buildMaze(c, r, s)
    // 出入口
    built.cells[1][0] = false
    built.cells[built.height - 2][built.width - 1] = false
    const glyph = (open: boolean) => (open ? ' ' : style === 'block' ? '██' : '──')
    const art = built.cells
      .map(row => row.map(open => (open ? (style === 'block' ? '  ' : '  ') : style === 'block' ? '██' : '██')).join(''))
      .join('\n')
    const passageCount = built.cells.flat().filter(v => !v).length
    return { ...built, art, passageCount, glyph, seedUsed: s }
  }, [cols, rows, seed, style])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`迷宫 ${maze.width} × ${maze.height}（${cols} × ${rows} 个格子，种子 ${maze.seedUsed}）`)
    lines.push(`通路格数：${maze.passageCount}`)
    lines.push('入口在左侧中间，出口在右下')
    lines.push('')
    lines.push(maze.art)
    return lines.join('\n')
  }, [maze, cols, rows])

  return (
    <ToolLayout title="迷宫生成器" description="按行列与随机种子生成 DFS 完美迷宫，输出可直接复制的 ASCII 图形。">
      <Panel title="参数">
        <div className="grid2">
          <Field label="列数（2–30）">
            <Input value={cols} onChange={setCols} type="number" min={2} max={30} ariaLabel="列数" />
          </Field>
          <Field label="行数（2–20）">
            <Input value={rows} onChange={setRows} type="number" min={2} max={20} ariaLabel="行数" />
          </Field>
          <Field label="随机种子" hint="同一种子结果固定，便于复现与出题">
            <Input value={seed} onChange={setSeed} type="number" ariaLabel="随机种子" />
          </Field>
          <Field label="墙的字符">
            <Segmented
              value={style}
              onChange={v => setStyle(v as 'block' | 'line')}
              options={[
                { value: 'block', label: '实心块 ██' },
                { value: 'line', label: '线条 ██' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button
            onClick={() => {
              // 由种子派生新种子，保持可复现
              setSeed(String((Number(seed) || 1) * 7919 + 13))
              toast('已换一个种子', 'success')
            }}
          >
            换一个迷宫
          </Button>
        </div>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{maze.width} × {maze.height} 字符</span>
          <span className="chip mono">通路 {maze.passageCount} 格</span>
          <span className="chip mono">种子 {maze.seedUsed}</span>
        </div>
      </Panel>

      <Panel
        title="迷宫"
        action={
          <Button
            onClick={() => {
              void copyText(maze.art)
              toast('已复制', 'success')
            }}
          >
            复制图形
          </Button>
        }
      >
        <pre
          className="mono"
          style={{ margin: 0, padding: 12, background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', overflow: 'auto', lineHeight: 1.1, fontSize: 12 }}
        >
          {maze.art}
        </pre>
      </Panel>

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>用深度优先搜索（递归回溯）挖通格子，生成的是任意两点间有且仅有一条通路的「完美迷宫」。</li>
          <li>随机数用 mulberry32 伪随机算法，同一种子在任何浏览器都会得到完全相同的迷宫。</li>
          <li>入口在左侧第二行，出口在右下角，可以直接用方向键或纸笔走一遍。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
