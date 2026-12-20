import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import styles from './graph.module.css'

type Token =
  | { type: 'num'; value: number }
  | { type: 'var' }
  | { type: 'op'; value: string }
  | { type: 'fn'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }

const FUNCS: Record<string, (value: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  ln: Math.log,
  lg: Math.log10,
  log2: Math.log2,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
}

function tokenize(source: string): Token[] {
  const text = source.replace(/\s+/g, '').toLowerCase()
  const tokens: Token[] = []
  let index = 0
  while (index < text.length) {
    const char = text[index]
    if (/[0-9.]/.test(char)) {
      const match = /^\d*\.?\d+(?:e[+-]?\d+)?/.exec(text.slice(index))
      if (!match) throw new Error('数字格式不正确')
      tokens.push({ type: 'num', value: Number(match[0]) })
      index += match[0].length
      continue
    }
    if (/[a-z]/.test(char)) {
      const match = /^[a-z]+/.exec(text.slice(index)) as RegExpExecArray
      const name = match[0]
      index += name.length
      if (name === 'x') tokens.push({ type: 'var' })
      else if (name === 'pi') tokens.push({ type: 'num', value: Math.PI })
      else if (name === 'e') tokens.push({ type: 'num', value: Math.E })
      else if (name in FUNCS) tokens.push({ type: 'fn', value: name })
      else throw new Error(`未知符号「${name}」，变量请用 x`)
      continue
    }
    if (char === '(') tokens.push({ type: 'lparen' })
    else if (char === ')') tokens.push({ type: 'rparen' })
    else if ('+-*/^%'.includes(char)) tokens.push({ type: 'op', value: char })
    else throw new Error(`无法识别的字符「${char}」`)
    index++
  }
  // 补隐式乘号：2x、3(x+1)、(x)(x)、2sin(x)
  const merged: Token[] = []
  for (let position = 0; position < tokens.length; position++) {
    const current = tokens[position]
    const previous = merged[merged.length - 1]
    if (
      previous &&
      (previous.type === 'num' || previous.type === 'var' || previous.type === 'rparen') &&
      (current.type === 'num' || current.type === 'var' || current.type === 'fn' || current.type === 'lparen')
    ) {
      merged.push({ type: 'op', value: '*' })
    }
    merged.push(current)
  }
  return merged
}

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, u: 4, '^': 3 }

function toRpn(tokens: Token[]): Token[] {
  const output: Token[] = []
  const stack: Token[] = []
  let previous: Token | undefined
  for (const token of tokens) {
    if (token.type === 'num' || token.type === 'var') output.push(token)
    else if (token.type === 'fn') stack.push(token)
    else if (token.type === 'lparen') stack.push(token)
    else if (token.type === 'rparen') {
      while (stack.length && stack[stack.length - 1].type !== 'lparen') output.push(stack.pop() as Token)
      if (!stack.length) throw new Error('括号不匹配')
      stack.pop()
      if (stack.length && stack[stack.length - 1].type === 'fn') output.push(stack.pop() as Token)
    } else if (token.type === 'op') {
      const isUnary =
        token.value === '-' &&
        (!previous || previous.type === 'op' || previous.type === 'lparen')
      const op = isUnary ? { type: 'op' as const, value: 'u' } : token
      while (stack.length) {
        const top = stack[stack.length - 1]
        if (top.type === 'fn') {
          output.push(stack.pop() as Token)
          continue
        }
        if (top.type !== 'op') break
        const topPrec = PRECEDENCE[top.value]
        const currentPrec = PRECEDENCE[op.value]
        const rightAssoc = op.value === '^' || op.value === 'u'
        if (topPrec > currentPrec || (topPrec === currentPrec && !rightAssoc)) {
          output.push(stack.pop() as Token)
        } else break
      }
      stack.push(op)
    }
    previous = token
  }
  while (stack.length) {
    const top = stack.pop() as Token
    if (top.type === 'lparen') throw new Error('括号不匹配')
    output.push(top)
  }
  return output
}

function evaluate(rpn: Token[], x: number): number {
  const stack: number[] = []
  for (const token of rpn) {
    if (token.type === 'num') stack.push(token.value)
    else if (token.type === 'var') stack.push(x)
    else if (token.type === 'fn') {
      const value = stack.pop()
      if (value === undefined) throw new Error('表达式不完整')
      stack.push(FUNCS[token.value](value))
    } else if (token.type === 'op') {
      if (token.value === 'u') {
        const value = stack.pop()
        if (value === undefined) throw new Error('表达式不完整')
        stack.push(-value)
        continue
      }
      const b = stack.pop()
      const a = stack.pop()
      if (a === undefined || b === undefined) throw new Error('表达式不完整')
      if (token.value === '+') stack.push(a + b)
      else if (token.value === '-') stack.push(a - b)
      else if (token.value === '*') stack.push(a * b)
      else if (token.value === '/') stack.push(a / b)
      else if (token.value === '%') stack.push(a % b)
      else stack.push(Math.pow(a, b))
    }
  }
  const result = stack.pop()
  if (result === undefined) throw new Error('表达式不完整')
  return result
}

const SAMPLES = ['sin(x)', 'x^3-3x', '1/x', 'sin(x)/x', 'sqrt(x)', 'ln(x)']

export default function GraphTool() {
  const [expression, setExpression] = useState('sin(x)')
  const [xMin, setXMin] = useState('-6.28')
  const [xMax, setXMax] = useState('6.28')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const { rpn, error } = useMemo(() => {
    try {
      return { rpn: toRpn(tokenize(expression)), error: '' }
    } catch (err) {
      return { rpn: [] as Token[], error: err instanceof Error ? err.message : '表达式有误' }
    }
  }, [expression])

  const range = useMemo(() => {
    const min = Number(xMin)
    const max = Number(xMax)
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return null
    return { min, max }
  }, [xMin, xMax])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !range || rpn.length === 0) return
    const width = canvas.clientWidth || 720
    const height = 420
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    const samples = 1200
    const xs: number[] = []
    const ys: number[] = []
    for (let index = 0; index <= samples; index++) {
      const x = range.min + ((range.max - range.min) * index) / samples
      xs.push(x)
      try {
        const y = evaluate(rpn, x)
        ys.push(Number.isFinite(y) ? y : Number.NaN)
      } catch {
        ys.push(Number.NaN)
      }
    }

    const finite = ys.filter((value) => Number.isFinite(value))
    let yMin = Math.min(...finite)
    let yMax = Math.max(...finite)
    if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
      yMin = -1
      yMax = 1
    }
    if (Math.abs(yMax - yMin) < 1e-9) {
      yMin -= 1
      yMax += 1
    }
    const padY = (yMax - yMin) * 0.12
    yMin -= padY
    yMax += padY
    // 裁剪极端值，避免 1/x 之类把视野拉爆
    const clip = Math.max(Math.abs(yMin), Math.abs(yMax))
    if (clip > 1e6) {
      yMin = Math.max(yMin, -1e3)
      yMax = Math.min(yMax, 1e3)
    }

    const toX = (x: number) => ((x - range.min) / (range.max - range.min)) * width
    const toY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height

    const styles = getComputedStyle(canvas)
    const gridColor = styles.getPropertyValue('--border').trim() || '#e5e7eb'
    const axisColor = styles.getPropertyValue('--text-muted').trim() || '#9ca3af'
    const lineColor = styles.getPropertyValue('--accent').trim() || '#4f46e5'

    const niceStep = (span: number) => {
      const rough = span / 8
      const magnitude = Math.pow(10, Math.floor(Math.log10(rough)))
      const normalized = rough / magnitude
      const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
      return step * magnitude
    }

    const stepX = niceStep(range.max - range.min)
    const stepY = niceStep(yMax - yMin)

    ctx.lineWidth = 1
    ctx.strokeStyle = gridColor
    ctx.fillStyle = axisColor
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace'

    for (let x = Math.ceil(range.min / stepX) * stepX; x <= range.max; x += stepX) {
      const px = toX(x)
      ctx.beginPath()
      ctx.moveTo(px, 0)
      ctx.lineTo(px, height)
      ctx.stroke()
      ctx.fillText(String(Number(x.toFixed(6))), px + 3, height - 4)
    }
    for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax; y += stepY) {
      const py = toY(y)
      ctx.beginPath()
      ctx.moveTo(0, py)
      ctx.lineTo(width, py)
      ctx.stroke()
      if (Math.abs(y) > stepY / 1000) ctx.fillText(String(Number(y.toFixed(6))), 4, py - 3)
    }

    ctx.strokeStyle = axisColor
    ctx.lineWidth = 1.4
    if (range.min <= 0 && range.max >= 0) {
      ctx.beginPath()
      ctx.moveTo(toX(0), 0)
      ctx.lineTo(toX(0), height)
      ctx.stroke()
    }
    if (yMin <= 0 && yMax >= 0) {
      ctx.beginPath()
      ctx.moveTo(0, toY(0))
      ctx.lineTo(width, toY(0))
      ctx.stroke()
    }

    ctx.strokeStyle = lineColor
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    ctx.beginPath()
    let started = false
    for (let index = 0; index < xs.length; index++) {
      const y = ys[index]
      if (!Number.isFinite(y) || y < yMin - (yMax - yMin) * 5 || y > yMax + (yMax - yMin) * 5) {
        started = false
        continue
      }
      const px = toX(xs[index])
      const py = toY(y)
      if (!started) {
        ctx.moveTo(px, py)
        started = true
      } else {
        ctx.lineTo(px, py)
      }
    }
    ctx.stroke()
  }, [rpn, range])

  return (
    <ToolLayout title="函数绘图" description="写一个含 x 的表达式，立刻画出曲线，坐标刻度自动适配">
      <Panel
        title="函数表达式"
        action={
          <div className="row">
            {SAMPLES.slice(0, 3).map((sample) => (
              <Button key={sample} variant="ghost" onClick={() => setExpression(sample)}>
                {sample}
              </Button>
            ))}
          </div>
        }
      >
        <Input value={expression} onChange={setExpression} placeholder="y = 例如 sin(x)/x" ariaLabel="函数表达式" />
        <div className={styles.rangeRow}>
          <Field label="x 下界">
            <Input value={xMin} onChange={setXMin} type="number" ariaLabel="x 下界" />
          </Field>
          <Field label="x 上界">
            <Input value={xMax} onChange={setXMax} type="number" ariaLabel="x 上界" />
          </Field>
        </div>
        <div className={styles.tips}>
          <span className="chip">变量用 x，常数 pi / e</span>
          <span className="chip">函数：sin cos tan ln lg log2 sqrt abs exp</span>
          <span className="chip">三角函数按弧度</span>
        </div>
        {error && <div className={styles.error}>{error}</div>}
      </Panel>

      <Panel title="图像">
        <div className={styles.canvasWrap}>
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>
      </Panel>
    </ToolLayout>
  )
}
