import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented } from '../../shared/components/Controls'

const COLS = 24
const ROWS = 14
const CELL = 26

type Algo = 'bfs' | 'dfs' | 'dijkstra' | 'astar'
type Paint = 'wall' | 'start' | 'end'

const key = (r: number, c: number) => r + ',' + c

const neighbors = (r: number, c: number) => {
  const out: { r: number; c: number }[] = []
  if (r > 0) out.push({ r: r - 1, c })
  if (r < ROWS - 1) out.push({ r: r + 1, c })
  if (c > 0) out.push({ r, c: c - 1 })
  if (c < COLS - 1) out.push({ r, c: c + 1 })
  return out
}

export default function PathfindingTool() {
  const [walls, setWalls] = useState<Set<string>>(() => new Set())
  const [start, setStart] = useState({ r: 7, c: 2 })
  const [end, setEnd] = useState({ r: 7, c: 21 })
  const [paint, setPaint] = useState<Paint>('wall')
  const [algo, setAlgo] = useState<Algo>('astar')
  const [visited, setVisited] = useState<string[]>([])
  const [path, setPath] = useState<string[]>([])
  const [reveal, setReveal] = useState(0)
  const [stats, setStats] = useState({ visited: 0, length: 0, cost: 0 })
  const timerRef = useRef<number | null>(null)

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const search = () => {
    stop()
    const blocked = new Set(walls)
    const from = key(start.r, start.c)
    const goal = key(end.r, end.c)
    const cameFrom = new Map<string, string>()
    const order: string[] = []
    const seen = new Set<string>([from])
    let found = false

    if (algo === 'dfs') {
      const stack: { r: number; c: number }[] = [start]
      while (stack.length > 0) {
        const node = stack.pop()
        if (!node) break
        const k = key(node.r, node.c)
        order.push(k)
        if (k === goal) {
          found = true
          break
        }
        neighbors(node.r, node.c).forEach((next) => {
          const nk = key(next.r, next.c)
          if (blocked.has(nk) || seen.has(nk)) return
          seen.add(nk)
          cameFrom.set(nk, k)
          stack.push(next)
        })
      }
    } else if (algo === 'bfs') {
      const queue: { r: number; c: number }[] = [start]
      while (queue.length > 0) {
        const node = queue.shift()
        if (!node) break
        const k = key(node.r, node.c)
        order.push(k)
        if (k === goal) {
          found = true
          break
        }
        neighbors(node.r, node.c).forEach((next) => {
          const nk = key(next.r, next.c)
          if (blocked.has(nk) || seen.has(nk)) return
          seen.add(nk)
          cameFrom.set(nk, k)
          queue.push(next)
        })
      }
    } else {
      const open: { r: number; c: number; g: number; f: number }[] = [
        { ...start, g: 0, f: Math.abs(start.r - end.r) + Math.abs(start.c - end.c) },
      ]
      const gScore = new Map<string, number>([[from, 0]])
      while (open.length > 0) {
        open.sort((a, b) => a.f - b.f)
        const node = open.shift()
        if (!node) break
        const k = key(node.r, node.c)
        if (order.includes(k)) continue
        order.push(k)
        if (k === goal) {
          found = true
          break
        }
        neighbors(node.r, node.c).forEach((next) => {
          const nk = key(next.r, next.c)
          if (blocked.has(nk)) return
          const tentative = node.g + 1
          const known = gScore.get(nk)
          if (known !== undefined && known <= tentative) return
          gScore.set(nk, tentative)
          cameFrom.set(nk, k)
          const h = algo === 'astar' ? Math.abs(next.r - end.r) + Math.abs(next.c - end.c) : 0
          open.push({ r: next.r, c: next.c, g: tentative, f: tentative + h })
        })
      }
    }

    const route: string[] = []
    if (found) {
      let cursor = goal
      while (cursor !== from) {
        route.unshift(cursor)
        const prev = cameFrom.get(cursor)
        if (!prev) break
        cursor = prev
      }
      route.unshift(from)
    }
    setVisited(order)
    setPath(route)
    setReveal(0)
    setStats({ visited: order.length, length: route.length, cost: Math.max(0, route.length - 1) })
    let counter = 0
    timerRef.current = window.setInterval(() => {
      counter += 3
      setReveal(counter)
      if (counter > order.length + route.length) stop()
    }, 16)
  }

  useEffect(() => () => stop(), [])

  const cellFromEvent = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const c = Math.floor(((event.clientX - rect.left) / rect.width) * COLS)
    const r = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS)
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return null
    return { r, c }
  }

  const onDown = (event: React.MouseEvent<HTMLDivElement>) => {
    const cell = cellFromEvent(event)
    if (!cell) return
    const k = key(cell.r, cell.c)
    if (paint === 'start') {
      setStart(cell)
      setWalls((prev) => {
        const next = new Set(prev)
        next.delete(k)
        return next
      })
      return
    }
    if (paint === 'end') {
      setEnd(cell)
      setWalls((prev) => {
        const next = new Set(prev)
        next.delete(k)
        return next
      })
      return
    }
    if ((cell.r === start.r && cell.c === start.c) || (cell.r === end.r && cell.c === end.c)) return
    setWalls((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  }

  const visitedShown = new Set(visited.slice(0, reveal))
  const pathShown = new Set(reveal > visited.length ? path.slice(0, reveal - visited.length) : [])

  return (
    <ToolLayout description="寻路算法演示：BFS、DFS、Dijkstra 与 A* 的搜索顺序与最终路径可视化，可自己画墙">
      <Panel title="设置">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented value={algo} onChange={(value) => setAlgo(value)} options={[{ value: 'bfs', label: 'BFS' }, { value: 'dfs', label: 'DFS' }, { value: 'dijkstra', label: 'Dijkstra' }, { value: 'astar', label: 'A*' }]} />
          <Segmented value={paint} onChange={(value) => setPaint(value)} options={[{ value: 'wall', label: '画墙' }, { value: 'start', label: '设起点' }, { value: 'end', label: '设终点' }]} />
          <Button onClick={search}>开始寻路</Button>
          <Button variant="ghost" onClick={() => { setWalls(new Set()); setVisited([]); setPath([]); setReveal(0); setStats({ visited: 0, length: 0, cost: 0 }) }}>清空</Button>
        </div>
        <div className="row" style={{ gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
          <span className="chip">访问节点 {stats.visited}</span>
          <span className="chip">路径长度 {stats.cost}</span>
          <span className="chip">蓝色为搜索顺序 · 黄色为最短路径</span>
        </div>
      </Panel>

      <Panel title="网格">
        <div
          onMouseDown={onDown}
          onMouseMove={(event) => { if (event.buttons === 1) onDown(event) }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(' + COLS + ', 1fr)',
            gap: 1,
            background: 'var(--border)',
            borderRadius: 8,
            overflow: 'hidden',
            cursor: 'crosshair',
            maxWidth: COLS * CELL,
            userSelect: 'none',
          }}
        >
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const k = key(r, c)
              const isStart = r === start.r && c === start.c
              const isEnd = r === end.r && c === end.c
              const isWall = walls.has(k)
              const isVisited = visitedShown.has(k)
              const isPath = pathShown.has(k)
              let background = 'var(--surface)'
              if (isWall) background = '#334155'
              else if (isPath) background = '#fde047'
              else if (isVisited) background = '#93c5fd'
              else if (isStart) background = '#22c55e'
              else if (isEnd) background = '#ef4444'
              return <div key={k} style={{ aspectRatio: '1 / 1', background }} />
            }),
          )}
        </div>
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>
          按住鼠标可连续画墙。BFS 保证最短路径但不看方向；DFS 走得深容易绕远；A* 用曼哈顿距离做启发，访问节点通常最少。
        </p>
      </Panel>
    </ToolLayout>
  )
}
