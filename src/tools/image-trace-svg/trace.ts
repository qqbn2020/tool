/** 位图轮廓描摹：Marching Squares 提边 + RDP 简化，输出多边形环 */

export type Ring = [number, number][]

/** 边编号：0 上、1 右、2 下、3 左；每项为该格子上的轮廓线段（起点边 → 终点边） */
const EDGE_CASES: Record<number, [number, number][]> = {
  0: [],
  1: [[0, 3]],
  2: [[1, 0]],
  3: [[1, 3]],
  4: [[2, 1]],
  5: [[0, 3], [2, 1]],
  6: [[2, 0]],
  7: [[2, 3]],
  8: [[3, 2]],
  9: [[0, 2]],
  10: [[0, 1], [3, 2]],
  11: [[1, 2]],
  12: [[3, 1]],
  13: [[0, 1]],
  14: [[3, 0]],
  15: [],
}

/** 单元格四条边的中点坐标（×2 便于整数键） */
const edgePoint = (x: number, y: number, edge: number): [number, number] => {
  switch (edge) {
    case 0:
      return [x * 2 + 1, y * 2]
    case 1:
      return [x * 2 + 2, y * 2 + 1]
    case 2:
      return [x * 2 + 1, y * 2 + 2]
    default:
      return [x * 2, y * 2 + 1]
  }
}

/** Ramer–Douglas–Peucker 简化 */
function simplify(points: Ring, tolerance: number): Ring {
  if (points.length <= 3 || tolerance <= 0) return points
  const sqTolerance = tolerance * tolerance
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length > 0) {
    const [first, last] = stack.pop() as [number, number]
    const [ax, ay] = points[first]
    const [bx, by] = points[last]
    let maxDist = 0
    let index = -1
    const dx = bx - ax
    const dy = by - ay
    const lenSq = dx * dx + dy * dy
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i]
      let dist: number
      if (lenSq === 0) {
        dist = (px - ax) ** 2 + (py - ay) ** 2
      } else {
        let t = ((px - ax) * dx + (py - ay) * dy) / lenSq
        t = Math.max(0, Math.min(1, t))
        dist = (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2
      }
      if (dist > maxDist) {
        maxDist = dist
        index = i
      }
    }
    if (maxDist > sqTolerance && index > 0) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  const out: Ring = []
  for (let i = 0; i < points.length; i++) if (keep[i]) out.push(points[i])
  return out
}

/**
 * 从二值掩码提取闭合轮廓
 * @param mask 1 表示前景
 */
export function traceMask(mask: Uint8Array, width: number, height: number, tolerance = 0.8): Ring[] {
  const segments: { from: string; to: string; a: [number, number]; b: [number, number] }[] = []
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : mask[y * width + x])

  for (let y = -1; y < height; y++) {
    for (let x = -1; x < width; x++) {
      const code = at(x, y) | (at(x + 1, y) << 1) | (at(x + 1, y + 1) << 2) | (at(x, y + 1) << 3)
      const cases = EDGE_CASES[code]
      if (!cases || cases.length === 0) continue
      for (const [fromEdge, toEdge] of cases) {
        const a = edgePoint(x, y, fromEdge)
        const b = edgePoint(x, y, toEdge)
        segments.push({ from: `${a[0]},${a[1]}`, to: `${b[0]},${b[1]}`, a, b })
      }
    }
  }

  const byStart = new Map<string, number[]>()
  segments.forEach((segment, index) => {
    const list = byStart.get(segment.from)
    if (list) list.push(index)
    else byStart.set(segment.from, [index])
  })

  const used = new Uint8Array(segments.length)
  const rings: Ring[] = []

  for (let index = 0; index < segments.length; index++) {
    if (used[index]) continue
    const ring: Ring = []
    let current = index
    let guard = 0
    while (guard++ < segments.length + 5) {
      used[current] = 1
      const segment = segments[current]
      ring.push([segment.a[0] / 2, segment.a[1] / 2])
      const nextList = byStart.get(segment.to)
      let next = -1
      if (nextList) {
        for (const candidate of nextList) {
          if (!used[candidate]) {
            next = candidate
            break
          }
        }
      }
      if (next < 0) break
      if (segments[next].to === segments[index].from) {
        used[next] = 1
        break
      }
      current = next
    }
    if (ring.length >= 3) rings.push(simplify(ring, tolerance))
  }

  return rings.filter((ring) => ring.length >= 3)
}

/** 把轮廓环拼成 SVG path 数据 */
export function ringsToPath(rings: Ring[]): string {
  return rings
    .map((ring) => {
      const head = `M${ring[0][0]} ${ring[0][1]}`
      const body = ring
        .slice(1)
        .map(([x, y]) => `L${x} ${y}`)
        .join('')
      return `${head}${body}Z`
    })
    .join('')
}
