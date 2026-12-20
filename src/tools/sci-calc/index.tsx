import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './sci-calc.module.css'

type AngleMode = 'deg' | 'rad'

function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) throw new Error('阶乘只支持非负整数')
  if (n > 170) throw new Error('阶乘结果超出可表示范围（n ≤ 170）')
  let out = 1
  for (let index = 2; index <= n; index++) out *= index
  return out
}

/** 递归下降求值器：+ - * / % ^ ! 括号、隐式乘、函数与常数 */
class Expr {
  private pos = 0
  private readonly src: string
  private readonly deg: boolean

  constructor(src: string, deg: boolean) {
    this.src = src
    this.deg = deg
  }

  parse(): number {
    const value = this.expr()
    this.skip()
    if (this.pos < this.src.length) throw new Error(`无法识别的字符「${this.src[this.pos]}」`)
    if (!Number.isFinite(value)) throw new Error('结果不是有限数值')
    return value
  }

  private skip() {
    while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) this.pos++
  }

  private peek(): string {
    this.skip()
    return this.src[this.pos] ?? ''
  }

  private expr(): number {
    let value = this.term()
    for (;;) {
      const char = this.peek()
      if (char === '+') {
        this.pos++
        value += this.term()
      } else if (char === '-') {
        this.pos++
        value -= this.term()
      } else return value
    }
  }

  private term(): number {
    let value = this.unary()
    for (;;) {
      const char = this.peek()
      if (char === '*' || char === '×' || char === '·') {
        this.pos++
        value *= this.unary()
      } else if (char === '/' || char === '÷') {
        this.pos++
        const divisor = this.unary()
        if (divisor === 0) throw new Error('除数不能为 0')
        value /= divisor
      } else if (char === '%') {
        this.pos++
        value %= this.unary()
      } else if (char === '(' || /[0-9a-zA-Z.]/.test(char)) {
        // 隐式乘法：2pi、3(4+5)、2sin(30)
        value *= this.unary()
      } else return value
    }
  }

  private unary(): number {
    const char = this.peek()
    if (char === '-') {
      this.pos++
      return -this.unary()
    }
    if (char === '+') {
      this.pos++
      return this.unary()
    }
    return this.power()
  }

  private power(): number {
    const base = this.postfix()
    if (this.peek() === '^') {
      this.pos++
      return Math.pow(base, this.unary())
    }
    return base
  }

  private postfix(): number {
    let value = this.primary()
    for (;;) {
      if (this.peek() === '!') {
        this.pos++
        value = factorial(value)
      } else return value
    }
  }

  private primary(): number {
    const char = this.peek()
    if (char === '(') {
      this.pos++
      const value = this.expr()
      if (this.peek() !== ')') throw new Error('缺少右括号')
      this.pos++
      return value
    }
    if (/[0-9.]/.test(char)) {
      const match = /^\d*\.?\d+(?:[eE][+-]?\d+)?/.exec(this.src.slice(this.pos))
      if (!match) throw new Error(`数字格式不正确：${this.src.slice(this.pos, this.pos + 8)}`)
      this.pos += match[0].length
      return Number(match[0])
    }
    if (/[a-zA-Z]/.test(char)) {
      const match = /^[a-zA-Z]+/.exec(this.src.slice(this.pos))
      const name = (match ? match[0] : '').toLowerCase()
      this.pos += name.length
      if (name === 'pi' || name === 'π') return Math.PI
      if (name === 'e') return Math.E
      if (name === 'ans') return NaN
      if (!(name in FUNCS)) throw new Error(`未知函数或常数「${name}」`)
      let argument: number
      if (this.peek() === '(') {
        this.pos++
        argument = this.expr()
        if (this.peek() !== ')') throw new Error('缺少右括号')
        this.pos++
      } else {
        argument = this.unary()
      }
      return FUNCS[name](argument, this.deg)
    }
    throw new Error('表达式不完整或含非法字符')
  }
}

const FUNCS: Record<string, (value: number, deg: boolean) => number> = {
  sin: (v, deg) => Math.sin(deg ? (v * Math.PI) / 180 : v),
  cos: (v, deg) => Math.cos(deg ? (v * Math.PI) / 180 : v),
  tan: (v, deg) => Math.tan(deg ? (v * Math.PI) / 180 : v),
  asin: (v, deg) => toAngle(Math.asin(v), deg),
  acos: (v, deg) => toAngle(Math.acos(v), deg),
  atan: (v, deg) => toAngle(Math.atan(v), deg),
  sinh: (v) => Math.sinh(v),
  cosh: (v) => Math.cosh(v),
  tanh: (v) => Math.tanh(v),
  ln: (v) => safeLog(Math.log(v), v),
  lg: (v) => safeLog(Math.log10(v), v),
  log: (v) => safeLog(Math.log10(v), v),
  log2: (v) => safeLog(Math.log2(v), v),
  sqrt: (v) => (v < 0 ? Number.NaN : Math.sqrt(v)),
  cbrt: (v) => Math.cbrt(v),
  abs: (v) => Math.abs(v),
  exp: (v) => Math.exp(v),
  round: (v) => Math.round(v),
  floor: (v) => Math.floor(v),
  ceil: (v) => Math.ceil(v),
}

function toAngle(value: number, deg: boolean): number {
  return deg ? (value * 180) / Math.PI : value
}

function safeLog(value: number, input: number): number {
  if (input <= 0) throw new Error('对数的真数必须大于 0')
  return value
}

function formatResult(value: number): string {
  if (!Number.isFinite(value)) return '结果不是有限数值'
  if (Number.isInteger(value) && Math.abs(value) < 1e15) return value.toLocaleString('en-US')
  const precise = Number(value.toPrecision(12))
  if (Math.abs(precise) < 1e-6 || Math.abs(precise) >= 1e15) return precise.toExponential(10)
  return String(precise)
}

const SAMPLES = ['sin(30)+cos(60)', '(1+2)^3!', 'sqrt(2)*2pi', 'ln(e^2)/log2(8)', '2^0.5*3!']
const INSERT = ['pi', 'e', '^', 'sqrt(', 'sin(', 'cos(', 'tan(', 'ln(', 'lg(', 'log2(', '!', 'abs(']

export default function SciCalcTool() {
  const [expression, setExpression] = useState(SAMPLES[0])
  const [mode, setMode] = useState<AngleMode>('deg')
  const toast = useToast()

  const { output, error } = useMemo(() => {
    const text = expression.trim()
    if (!text) return { output: '', error: '' }
    try {
      const value = new Expr(text, mode === 'deg').parse()
      return { output: formatResult(value), error: '' }
    } catch (err) {
      return { output: '', error: err instanceof Error ? err.message : '表达式有误' }
    }
  }, [expression, mode])

  return (
    <ToolLayout
      title="科学计算器"
      description="直接输入表达式即时求值，支持三角函数、对数、指数、阶乘与括号，全在本地计算"
    >
      <Panel
        title="表达式"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setExpression(SAMPLES[Math.floor(Math.random() * SAMPLES.length)])}>
              随机示例
            </Button>
            <Button variant="ghost" onClick={() => setExpression('')}>
              清空
            </Button>
          </div>
        }
      >
        <div className={styles.topRow}>
          <Input
            value={expression}
            onChange={setExpression}
            placeholder="例如 sin(30)+cos(60) 或 (1+2)^3!"
            ariaLabel="数学表达式"
          />
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'deg', label: '角度' },
              { value: 'rad', label: '弧度' },
            ]}
          />
        </div>
        <div className={styles.chips}>
          {INSERT.map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              onClick={() => setExpression((prev) => prev + item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className={styles.hint}>
          支持 <code>+ - * / % ^ !</code> 与隐式乘（<code>2pi</code>、<code>3(4+5)</code>），函数：
          sin cos tan asin acos atan sinh cosh tanh ln lg log2 sqrt cbrt abs exp round floor ceil
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.result}>{output || '—'}</div>
        )}
      </Panel>
    </ToolLayout>
  )
}
