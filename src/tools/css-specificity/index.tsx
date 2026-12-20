import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, TextBox } from '../../shared/components/Controls'

interface Score {
  inline: number
  id: number
  cls: number
  tag: number
}

const emptyScore = (): Score => ({ inline: 0, id: 0, cls: 0, tag: 0 })

const addScore = (a: Score, b: Score): Score => ({
  inline: a.inline + b.inline,
  id: a.id + b.id,
  cls: a.cls + b.cls,
  tag: a.tag + b.tag,
})

/** 把一个复合选择器（不含逗号与组合符）解析成权重 */
const scoreCompound = (compound: string): Score => {
  const score = emptyScore()
  // 先剥掉所有伪类函数的参数，避免 :is(#x, .y) 里的 # 与 . 被外层重复计入
  const outer = compound.replace(/::?[a-zA-Z-]+\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '')
  score.id += (outer.match(/#[^\s>+~.#:[(]+/g) ?? []).length
  score.cls += (outer.match(/\.[^\s>+~.#:[(]+/g) ?? []).length
  score.cls += (outer.match(/\[[^\]]*\]/g) ?? []).length
  const clean = compound.replace(/#[^\s>+~.#:[(]+/g, '')
  // 伪类（:not / :is / :has 内部的选择器才计数，:where 内部不计）
  const pseudoRegex = /::?([a-zA-Z-]+)(\(([^()]*(?:\([^()]*\)[^()]*)*)\))?/g
  let match = pseudoRegex.exec(compound)
  while (match) {
    const name = match[1].toLowerCase()
    const args = match[3] ?? ''
    if (name === 'where') {
      // :where() 权重恒为 0，内部不计
    } else if (['not', 'is', 'has', 'matches', 'any'].includes(name)) {
      // 取内部选择器中权重最高的一个
      const inner = args.split(',').map((item) => scoreSelector(item.trim()))
      const best = inner.reduce((acc, item) => (compare(item, acc) > 0 ? item : acc), emptyScore())
      const merged = addScore(score, best)
      score.id += merged.id
      score.cls += merged.cls
      score.tag += merged.tag
    } else if (name === 'before' || name === 'after' || name === 'first-line' || name === 'first-letter' || name === 'placeholder' || name === 'selection') {
      // 伪元素算 tag 级
      score.tag += 1
    } else {
      score.cls += 1
    }
    match = pseudoRegex.exec(compound)
  }
  const stripped = clean
    .replace(/\.[^\s>+~.#:[(]+/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/::?[a-zA-Z-]+(\([^)]*\))?/g, ' ')
  const tags = stripped.match(/(^|[\s>+~])([a-zA-Z][a-zA-Z0-9-]*|\*)/g) ?? []
  tags.forEach((item) => {
    const name = item.replace(/^[\s>+~]+/, '')
    if (name && name !== '*') score.tag += 1
  })
  return score
}

/** 按顶层组合符切分，括号内的空格与逗号不切 */
const splitCompounds = (selector: string): string[] => {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const char of selector) {
    if (char === '(') depth += 1
    if (char === ')') depth = Math.max(0, depth - 1)
    const isCombinator = depth === 0 && /[\s>+~]/.test(char)
    if (isCombinator) {
      if (current) parts.push(current)
      current = ''
    } else {
      current += char
    }
  }
  if (current) parts.push(current)
  return parts
}

const scoreSelector = (selector: string): Score =>
  splitCompounds(selector).reduce((acc, part) => addScore(acc, scoreCompound(part)), emptyScore())

const compare = (a: Score, b: Score): number => {
  if (a.inline !== b.inline) return a.inline - b.inline
  if (a.id !== b.id) return a.id - b.id
  if (a.cls !== b.cls) return a.cls - b.cls
  return a.tag - b.tag
}

const toCode = (score: Score) => `${score.inline},${score.id},${score.cls},${score.tag}`
const toHex = (score: Score) => `0x${score.id.toString(16).padStart(2, '0')}${score.cls.toString(16).padStart(2, '0')}${score.tag.toString(16).padStart(2, '0')}`

export default function CssSpecificityTool() {
  const [input, setInput] = useState('.card .title > span:hover\n#app .card\nul li a\n:where(.a, .b) .c\n:is(#x, .y) p')

  const out = useMemo(() => {
    const selectors = input
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    const scored = selectors.map((selector) => {
      const s = selector.startsWith('.') || selector.startsWith('#') || /^[a-zA-Z:*[]/.test(selector)
        ? scoreSelector(selector.replace(/!important\s*$/, ''))
        : emptyScore()
      return { selector, score: s }
    })
    const winner = scored.reduce<{ selector: string; score: Score } | null>(
      (acc, item) => (acc === null || compare(item.score, acc.score) > 0 ? item : acc),
      null,
    )
    const text = scored
      .map((item) => `${item.selector}\n  (${toCode(item.score)})  ${toHex(item.score)}${item.selector === winner?.selector ? '  ← 权重最高' : ''}`)
      .join('\n\n')
    return { scored, winner, text }
  }, [input])

  return (
    <ToolLayout title="CSS 选择器权重计算" description="(a,b,c) 三元组比大小：行内样式 > ID > 类/属性/伪类 > 标签/伪元素；:where() 恒为 0，:is() 取内部最高">
      <Panel title="选择器（一行一个）">
        <Field label="选择器列表" hint="支持后代、子、兄弟组合符与 :is / :not / :where">
          <TextBox value={input} onChange={setInput} rows={7} />
        </Field>
      </Panel>

      <Panel title="权重">
        <table className="data-table">
          <thead>
            <tr>
              <th>选择器</th>
              <th style={{ width: 140 }}>(a,b,c)</th>
              <th style={{ width: 120 }}>十六进制</th>
            </tr>
          </thead>
          <tbody>
            {out.scored.map((item) => (
              <tr key={item.selector}>
                <td className="mono">
                  {item.selector}
                  {item.selector === out.winner?.selector && <span className="chip chip-ok" style={{ marginLeft: 8 }}>最高</span>}
                </td>
                <td className="mono" style={{ fontWeight: 600 }}>({toCode(item.score)})</td>
                <td className="mono faint">{toHex(item.score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          第一位是行内 style（这里恒为 0，因为选择器本身不含行内样式）；比较时从左到右，前一位分高就直接赢，不会「累加」。
        </p>
      </Panel>

      <Panel title="规则速查">
        <table className="data-table">
          <tbody>
            <tr><td className="mono" style={{ width: 220 }}>#id</td><td>(0,1,0,0)</td></tr>
            <tr><td className="mono">.class / [attr] / :hover</td><td>(0,0,1,0)</td></tr>
            <tr><td className="mono">div / ::before</td><td>(0,0,0,1)</td></tr>
            <tr><td className="mono">:where(…)</td><td>(0,0,0,0) 恒为零</td></tr>
            <tr><td className="mono">:is(…, …) / :not(…)</td><td>取括号内权重最高的一个</td></tr>
            <tr><td className="mono">*</td><td>(0,0,0,0)</td></tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
