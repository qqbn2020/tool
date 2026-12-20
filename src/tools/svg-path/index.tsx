import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Command = 'M' | 'L' | 'C' | 'Q' | 'A' | 'Z'
interface Segment {
  cmd: Command
  values: number[]
}

const ARG_COUNT: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }

const parsePath = (d: string): Segment[] => {
  const segments: Segment[] = []
  let cx = 0
  let cy = 0
  let startX = 0
  let startY = 0
  let lastControlX = 0
  let lastControlY = 0
  let lastCmd = ''
  const chunks = d.match(/[MmLlHhVvCcSsQqTtAaZz][^MmLlHhVvCcSsQqTtAaZz]*/g) ?? []
  for (const chunk of chunks) {
    const rawCmd = chunk[0]
    const upper = rawCmd.toUpperCase()
    const relative = rawCmd !== upper
    const numbers = (chunk.slice(1).match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []).map(Number)
    const count = ARG_COUNT[upper]
    if (count === 0) {
      segments.push({ cmd: 'Z', values: [] })
      cx = startX
      cy = startY
      lastCmd = 'Z'
      continue
    }
    if (numbers.length < count) throw new Error(`「${rawCmd}」参数不足，需要 ${count} 个数字`)
    for (let index = 0; index + count <= numbers.length; index += count) {
      const values = numbers.slice(index, index + count)
      const ox = relative ? cx : 0
      const oy = relative ? cy : 0
      if (upper === 'M') {
        cx = values[0] + ox
        cy = values[1] + oy
        startX = cx
        startY = cy
        segments.push({ cmd: 'M', values: [cx, cy] })
        lastCmd = 'M'
      } else if (upper === 'L') {
        cx = values[0] + ox
        cy = values[1] + oy
        segments.push({ cmd: 'L', values: [cx, cy] })
        lastCmd = 'L'
      } else if (upper === 'H') {
        cx = values[0] + ox
        segments.push({ cmd: 'L', values: [cx, cy] })
        lastCmd = 'L'
      } else if (upper === 'V') {
        cy = values[0] + oy
        segments.push({ cmd: 'L', values: [cx, cy] })
        lastCmd = 'L'
      } else if (upper === 'C') {
        const [x1, y1, x2, y2, x, y] = values
        const p1: [number, number] = [x1 + ox, y1 + oy]
        const p2: [number, number] = [x2 + ox, y2 + oy]
        cx = x + ox
        cy = y + oy
        segments.push({ cmd: 'C', values: [...p1, ...p2, cx, cy] })
        lastControlX = p2[0]
        lastControlY = p2[1]
        lastCmd = 'C'
      } else if (upper === 'S') {
        const [x2, y2, x, y] = values
        const reflectX = lastCmd === 'C' ? 2 * cx - lastControlX : cx
        const reflectY = lastCmd === 'C' ? 2 * cy - lastControlY : cy
        const p2: [number, number] = [x2 + ox, y2 + oy]
        cx = x + ox
        cy = y + oy
        segments.push({ cmd: 'C', values: [reflectX, reflectY, ...p2, cx, cy] })
        lastControlX = p2[0]
        lastControlY = p2[1]
        lastCmd = 'C'
      } else if (upper === 'Q') {
        const [x1, y1, x, y] = values
        const p1: [number, number] = [x1 + ox, y1 + oy]
        cx = x + ox
        cy = y + oy
        segments.push({ cmd: 'Q', values: [...p1, cx, cy] })
        lastControlX = p1[0]
        lastControlY = p1[1]
        lastCmd = 'Q'
      } else if (upper === 'T') {
        const reflectX = lastCmd === 'Q' ? 2 * cx - lastControlX : cx
        const reflectY = lastCmd === 'Q' ? 2 * cy - lastControlY : cy
        cx = values[0] + ox
        cy = values[1] + oy
        segments.push({ cmd: 'Q', values: [reflectX, reflectY, cx, cy] })
        lastControlX = reflectX
        lastControlY = reflectY
        lastCmd = 'Q'
      } else if (upper === 'A') {
        const [rx, ry, rotation, largeArc, sweep, x, y] = values
        cx = x + ox
        cy = y + oy
        segments.push({ cmd: 'A', values: [rx, ry, rotation, largeArc, sweep, cx, cy] })
        lastCmd = 'A'
      }
    }
  }
  return segments
}

const round = (value: number): number => Number(value.toFixed(3))

const transform = (segments: Segment[], sx: number, sy: number, dx: number, dy: number, flipX: boolean, flipY: boolean): Segment[] =>
  segments.map((segment) => {
    if (segment.cmd === 'Z') return segment
    if (segment.cmd === 'A') {
      const [rx, ry, rotation, largeArc, sweep, x, y] = segment.values
      return {
        cmd: 'A' as Command,
        values: [round(rx * Math.abs(sx)), round(ry * Math.abs(sy)), rotation, largeArc, flipX !== flipY ? 1 - sweep : sweep, round(x * sx * (flipX ? -1 : 1) + dx), round(y * sy * (flipY ? -1 : 1) + dy)],
      }
    }
    const values: number[] = []
    for (let index = 0; index < segment.values.length; index += 2) {
      values.push(round(segment.values[index] * sx * (flipX ? -1 : 1) + dx))
      values.push(round(segment.values[index + 1] * sy * (flipY ? -1 : 1) + dy))
    }
    return { cmd: segment.cmd, values }
  })

const serialize = (segments: Segment[]): string =>
  segments.map((segment) => (segment.cmd === 'Z' ? 'Z' : `${segment.cmd}${segment.values.join(' ')}`)).join(' ')

const bounds = (segments: Segment[]): { minX: number; minY: number; maxX: number; maxY: number } | null => {
  const points: [number, number][] = []
  let current: [number, number] = [0, 0]
  for (const segment of segments) {
    if (segment.cmd === 'M' || segment.cmd === 'L') {
      current = [segment.values[0], segment.values[1]]
      points.push(current)
    } else if (segment.cmd === 'C') {
      const [x1, y1, x2, y2, x, y] = segment.values
      for (let step = 0; step <= 12; step++) {
        const t = step / 12
        const mt = 1 - t
        points.push([
          mt ** 3 * current[0] + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t ** 3 * x,
          mt ** 3 * current[1] + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t ** 3 * y,
        ])
      }
      current = [x, y]
    } else if (segment.cmd === 'Q') {
      const [x1, y1, x, y] = segment.values
      for (let step = 0; step <= 12; step++) {
        const t = step / 12
        const mt = 1 - t
        points.push([mt * mt * current[0] + 2 * mt * t * x1 + t * t * x, mt * mt * current[1] + 2 * mt * t * y1 + t * t * y])
      }
      current = [x, y]
    } else if (segment.cmd === 'A') {
      current = [segment.values[5], segment.values[6]]
      points.push(current)
    }
  }
  if (points.length === 0) return null
  return {
    minX: Math.min(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)),
    maxX: Math.max(...points.map(([x]) => x)),
    maxY: Math.max(...points.map(([, y]) => y)),
  }
}

const SAMPLE = 'M10 10 h30 v20 h-30 z M60 10 C70 10 80 20 80 30 S70 50 60 50 L50 30 Z'

export default function SvgPathTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [scaleX, setScaleX] = useState('2')
  const [scaleY, setScaleY] = useState('2')
  const [offsetX, setOffsetX] = useState('0')
  const [offsetY, setOffsetY] = useState('0')
  const [flip, setFlip] = useState<'none' | 'x' | 'y'>('none')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      const segments = parsePath(raw)
      if (segments.length === 0) return { error: '没有解析到任何命令', absolute: '', counts: [] as [string, number][], box: null, transformed: '', preview: '' }
      const counts = new Map<string, number>()
      for (const segment of segments) counts.set(segment.cmd, (counts.get(segment.cmd) ?? 0) + 1)
      const absolute = serialize(segments)
      const box = bounds(segments)
      const sx = Number(scaleX) || 1
      const sy = Number(scaleY) || 1
      const dx = Number(offsetX) || 0
      const dy = Number(offsetY) || 0
      const moved = transform(segments, sx, sy, dx, dy, flip === 'x', flip === 'y')
      const transformed = serialize(moved)
      const previewBox = bounds(moved) ?? { minX: 0, minY: 0, maxX: 100, maxY: 100 }
      const padding = 4
      const viewBox = `${previewBox.minX - padding} ${previewBox.minY - padding} ${previewBox.maxX - previewBox.minX + padding * 2} ${previewBox.maxY - previewBox.minY + padding * 2}`
      return { error: '', absolute, counts: [...counts.entries()], box, transformed, preview: viewBox }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '路径解析失败', absolute: '', counts: [] as [string, number][], box: null, transformed: '', preview: '' }
    }
  }, [raw, scaleX, scaleY, offsetX, offsetY, flip])

  return (
    <ToolLayout title="SVG 路径工具" description="看懂一段 path：命令构成、绝对坐标、包围盒，再按倍数缩放或镜像后输出新的 d">
      <Panel
        title="路径 d"
        action={
          <Button variant="ghost" onClick={() => copyText(out.transformed).then((ok) => toast(ok ? '已复制新 d' : '复制失败', ok ? 'success' : 'error'))}>
            复制新 d
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={4} placeholder="M10 10 L20 20 …" />
        {out.error && <p className="faint" style={{ marginTop: 10 }}>{out.error}</p>}
      </Panel>

      <Panel title="变换">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="横向倍数" inline>
            <Input value={scaleX} onChange={setScaleX} type="number" step={0.1} ariaLabel="横向倍数" />
          </Field>
          <Field label="纵向倍数" inline>
            <Input value={scaleY} onChange={setScaleY} type="number" step={0.1} ariaLabel="纵向倍数" />
          </Field>
          <Field label="平移 X" inline>
            <Input value={offsetX} onChange={setOffsetX} type="number" ariaLabel="平移 X" />
          </Field>
          <Field label="平移 Y" inline>
            <Input value={offsetY} onChange={setOffsetY} type="number" ariaLabel="平移 Y" />
          </Field>
          <Field label="镜像" inline>
            <select
              value={flip}
              onChange={(event) => setFlip(event.target.value as 'none' | 'x' | 'y')}
              aria-label="镜像方向"
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
            >
              <option value="none">不镜像</option>
              <option value="x">水平翻转</option>
              <option value="y">垂直翻转</option>
            </select>
          </Field>
        </div>
      </Panel>

      {!out.error && (
        <>
          <Panel title="统计">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 150 }}>命令构成</td>
                  <td className="mono">{out.counts.map(([cmd, count]) => `${cmd}×${count}`).join('  ') || '—'}</td>
                </tr>
                <tr>
                  <td>包围盒（近似）</td>
                  <td className="mono">
                    {out.box ? `x ${round(out.box.minX)} … ${round(out.box.maxX)}，y ${round(out.box.minY)} … ${round(out.box.maxY)}（${round(out.box.maxX - out.box.minX)} × ${round(out.box.maxY - out.box.minY)}）` : '—'}
                  </td>
                </tr>
                <tr>
                  <td>建议 viewBox</td>
                  <td className="mono">{out.preview}</td>
                </tr>
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              曲线包围盒是对贝塞尔采样 12 段求极值，接近但不等于精确解；圆弧 A 只取端点，不做精确展开。
            </p>
          </Panel>

          <Panel title="绝对命令（H/V/S/T 已展开）">
            <ResultBox value={out.absolute} rows={4} />
          </Panel>

          <Panel title="变换后的 d">
            <ResultBox value={out.transformed} rows={4} />
          </Panel>

          <Panel title="预览">
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--surface-2)', padding: 8 }}>
              <svg viewBox={out.preview} style={{ width: '100%', height: 240, display: 'block' }} aria-label="路径预览">
                <path d={out.transformed} fill="none" stroke="var(--accent)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
            <p className="faint" style={{ marginTop: 8 }}>
              预览用的是变换后的路径与自动算出的 viewBox，可以直接把 d 和 viewBox 拿去用。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
