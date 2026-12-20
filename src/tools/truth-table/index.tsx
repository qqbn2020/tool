import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

type Token = { type: 'var' | 'not' | 'and' | 'or' | 'xor' | 'lparen' | 'rparen' | 'const'; value: string }

const tokenize = (source: string): Token[] => {
  const tokens: Token[] = []
  let index = 0
  const text = source.replace(/∧/g, '&').replace(/∨/g, '|').replace(/¬/g, '!').replace(/⊕/g, '^')
  while (index < text.length) {
    const char = text[index]
    if (/\s/.test(char)) {
      index += 1
      continue
    }
    if (/[A-Za-z]/.test(char)) {
      let word = ''
      while (index < text.length && /[A-Za-z]/.test(text[index])) word += text[index++]
      const lower = word.toLowerCase()
      if (lower === 'and') tokens.push({ type: 'and', value: '&' })
      else if (lower === 'or') tokens.push({ type: 'or', value: '|' })
      else if (lower === 'not') tokens.push({ type: 'not', value: '!' })
      else if (lower === 'true' || lower === 't') tokens.push({ type: 'const', value: '1' })
      else if (lower === 'false' || lower === 'f') tokens.push({ type: 'const', value: '0' })
      else if (word.length === 1) tokens.push({ type: 'var', value: word.toUpperCase() })
      else throw new Error(`无法识别的标识符「${word}」，变量请用单个字母 A–Z`)
      continue
    }
    if (char === '!' || char === '~') tokens.push({ type: 'not', value: '!' })
    else if (char === '&') tokens.push({ type: 'and', value: '&' })
    else if (char === '*' || char === '·' || char === '⋅') tokens.push({ type: 'and', value: '&' })
    else if (char === '|' || char === '+') tokens.push({ type: 'or', value: '|' })
    else if (char === '^') tokens.push({ type: 'xor', value: '^' })
    else if (char === '(') tokens.push({ type: 'lparen', value: '(' })
    else if (char === ')') tokens.push({ type: 'rparen', value: ')' })
    else if (char === '0') tokens.push({ type: 'const', value: '0' })
    else if (char === '1') tokens.push({ type: 'const', value: '1' })
    else throw new Error(`不支持的字符「${char}」`)
    index += 1
  }
  return tokens
}

const parse = (tokens: Token[]): ((env: Record<string, boolean>) => boolean) => {
  let pointer = 0
  const peek = () => tokens[pointer]

  const parseOr = (): ((env: Record<string, boolean>) => boolean) => {
    let left = parseXor()
    while (peek()?.type === 'or') {
      pointer += 1
      const right = parseXor()
      const leftValue = left
      left = (env) => leftValue(env) || right(env)
    }
    return left
  }

  const parseXor = (): ((env: Record<string, boolean>) => boolean) => {
    let left = parseAnd()
    while (peek()?.type === 'xor') {
      pointer += 1
      const right = parseAnd()
      const leftValue = left
      left = (env) => leftValue(env) !== right(env)
    }
    return left
  }

  const parseAnd = (): ((env: Record<string, boolean>) => boolean) => {
    let left = parseUnary()
    while (peek()?.type === 'and') {
      pointer += 1
      const right = parseUnary()
      const leftValue = left
      left = (env) => leftValue(env) && right(env)
    }
    return left
  }

  const parseUnary = (): ((env: Record<string, boolean>) => boolean) => {
    const token = peek()
    if (token?.type === 'not') {
      pointer += 1
      const inner = parseUnary()
      return (env) => !inner(env)
    }
    return parsePrimary()
  }

  const parsePrimary = (): ((env: Record<string, boolean>) => boolean) => {
    const token = peek()
    if (!token) throw new Error('表达式不完整')
    if (token.type === 'var') {
      pointer += 1
      const name = token.value
      return (env) => Boolean(env[name])
    }
    if (token.type === 'const') {
      pointer += 1
      return () => token.value === '1'
    }
    if (token.type === 'lparen') {
      pointer += 1
      const inner = parseOr()
      if (peek()?.type !== 'rparen') throw new Error('括号没有闭合')
      pointer += 1
      return inner
    }
    throw new Error(`多余的符号「${token.value}」`)
  }

  const result = parseOr()
  if (pointer < tokens.length) throw new Error('表达式末尾有多余内容')
  return result
}

const buildTable = (source: string) => {
  const tokens = tokenize(source)
  const evaluate = parse(tokens)
  const vars = [...new Set(tokens.filter((token) => token.type === 'var').map((token) => token.value))].sort()
  if (vars.length > 6) throw new Error('变量最多 6 个（64 行），再多表格就没法看了')
  const rows: { env: Record<string, boolean>; value: boolean; index: number }[] = []
  const total = 2 ** vars.length
  for (let index = 0; index < total; index++) {
    const env: Record<string, boolean> = {}
    vars.forEach((name, position) => {
      env[name] = Boolean(index & (1 << (vars.length - 1 - position)))
    })
    rows.push({ env, value: evaluate(env), index })
  }
  const ones = rows.filter((row) => row.value).length
  const minterms = rows.filter((row) => row.value).map((row) => row.index)
  const kind = ones === rows.length ? '重言式（永真）' : ones === 0 ? '矛盾式（永假）' : ones >= rows.length / 2 ? '可满足，偏真' : '可满足，偏假'
  return { rows, vars, ones, total, minterms, kind }
}

export default function TruthTableTool() {
  const [expr, setExpr] = useState('(A & !B) | C')

  const out = useMemo(() => {
    try {
      return { error: '', table: buildTable(expr) }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '解析失败', table: null }
    }
  }, [expr])

  return (
    <ToolLayout title="布尔真值表" description="离散数学作业、逻辑电路、权限条件判断——把表达式列成表，永真还是矛盾一目了然">
      <Panel title="表达式">
        <Field label="逻辑表达式" hint="支持 A–Z 变量、! ~ ¬ 取反、& * 与、| + 或、^ 异或、括号；也可写 and / or / not">
          <Input value={expr} onChange={setExpr} placeholder="(A & !B) | C" ariaLabel="逻辑表达式" />
        </Field>
      </Panel>

      {out.error || !out.table ? (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结论">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 170 }}>变量</td>
                  <td className="mono">{out.table.vars.join(', ') || '（无变量，常量表达式）'}</td>
                </tr>
                <tr>
                  <td>取值组合</td>
                  <td className="mono">{out.table.total} 行，其中为真 {out.table.ones} 行</td>
                </tr>
                <tr>
                  <td>性质</td>
                  <td style={{ color: out.table.ones === 0 ? 'var(--danger)' : out.table.ones === out.table.total ? 'var(--success)' : 'var(--text)' }}>
                    {out.table.kind}
                  </td>
                </tr>
                <tr>
                  <td>极小项 Σm</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{out.table.minterms.length ? out.table.minterms.join(', ') : '（空集）'}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="真值表">
            <table className="data-table">
              <thead>
                <tr>
                  {out.table.vars.map((name) => (
                    <th key={name} style={{ width: 80 }}>{name}</th>
                  ))}
                  <th style={{ width: 90 }}>结果</th>
                  <th>m</th>
                </tr>
              </thead>
              <tbody>
                {out.table.rows.map((row) => (
                  <tr key={row.index}>
                    {out.table.vars.map((name) => (
                      <td key={name} className="mono">{row.env[name] ? '1' : '0'}</td>
                    ))}
                    <td className="mono" style={{ color: row.value ? 'var(--success)' : 'var(--faint, var(--text-muted))', fontWeight: row.value ? 600 : 400 }}>
                      {row.value ? '1' : '0'}
                    </td>
                    <td className="mono faint">m{row.index}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              行序按变量字母顺序、从全 0 到全 1（m0 = 全部为假），与教科书一致；极小项编号就是对应行取真时的十进制下标。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
