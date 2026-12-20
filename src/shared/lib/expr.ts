/**
 * 轻量数学表达式求值器（不依赖 eval）
 * 支持：+ - * / % ^、括号、隐式乘号（2x、3(x+1)、(x)(x)、2sin(x)）、
 * 常数 pi / e / tau、变量（由调用方声明）、常用函数。
 */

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
  sign: Math.sign,
}

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 }

type Token =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'op'; value: string }
  | { type: 'fn'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, u: 4, '^': 3 }

function tokenize(source: string, variables: string[]): Token[] {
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
      if (variables.includes(name)) tokens.push({ type: 'var', name })
      else if (name in CONSTS) tokens.push({ type: 'num', value: CONSTS[name] })
      else if (name in FUNCS) tokens.push({ type: 'fn', value: name })
      else throw new Error(`未知符号「${name}」，可用变量：${variables.join('、')}`)
      continue
    }
    if (char === '(') tokens.push({ type: 'lparen' })
    else if (char === ')') tokens.push({ type: 'rparen' })
    else if ('+-*/^%'.includes(char)) tokens.push({ type: 'op', value: char })
    else throw new Error(`无法识别的字符「${char}」`)
    index += 1
  }

  // 补隐式乘号
  const merged: Token[] = []
  for (const token of tokens) {
    const previous = merged[merged.length - 1]
    if (
      previous &&
      (previous.type === 'num' || previous.type === 'var' || previous.type === 'rparen') &&
      (token.type === 'num' || token.type === 'var' || token.type === 'fn' || token.type === 'lparen')
    ) {
      merged.push({ type: 'op', value: '*' })
    }
    merged.push(token)
  }
  return merged
}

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
    } else {
      const isUnary = token.value === '-' && (!previous || previous.type === 'op' || previous.type === 'lparen')
      const op = isUnary ? { type: 'op' as const, value: 'u' } : token
      while (stack.length) {
        const top = stack[stack.length - 1]
        if (top.type === 'fn') {
          output.push(stack.pop() as Token)
          continue
        }
        if (top.type !== 'op') break
        const rightAssoc = op.value === '^' || op.value === 'u'
        if (PRECEDENCE[top.value] > PRECEDENCE[op.value] || (PRECEDENCE[top.value] === PRECEDENCE[op.value] && !rightAssoc)) {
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

export type Evaluator = (vars: Record<string, number>) => number

/** 编译表达式，返回可反复调用的求值函数；表达式有误时抛出可读错误 */
export function compile(source: string, variables: string[] = ['x']): Evaluator {
  if (!source.trim()) throw new Error('表达式为空')
  const rpn = toRpn(tokenize(source, variables))
  return (vars: Record<string, number>) => {
    const stack: number[] = []
    for (const token of rpn) {
      if (token.type === 'num') stack.push(token.value)
      else if (token.type === 'var') stack.push(vars[token.name] ?? 0)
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
        const right = stack.pop()
        const left = stack.pop()
        if (left === undefined || right === undefined) throw new Error('表达式不完整')
        if (token.value === '+') stack.push(left + right)
        else if (token.value === '-') stack.push(left - right)
        else if (token.value === '*') stack.push(left * right)
        else if (token.value === '/') stack.push(left / right)
        else if (token.value === '%') stack.push(left % right)
        else stack.push(Math.pow(left, right))
      }
    }
    const result = stack.pop()
    if (result === undefined) throw new Error('表达式不完整')
    return result
  }
}

/** 数字格式化：去掉浮点尾差，过大/过小转科学计数法 */
export function fmt(value: number, digits = 10): string {
  if (!Number.isFinite(value)) return String(value)
  if (value === 0) return '0'
  if (Math.abs(value) >= 1e15 || Math.abs(value) < 1e-9) return value.toExponential(6)
  return String(Number(value.toPrecision(digits)))
}
