import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, TextBox } from '../../shared/components/Controls'

interface Token {
  type: 'same' | 'del' | 'add'
  text: string
}

/** 中文按字、英文与数字按词切分，标点单独成词 */
const tokenize = (text: string): string[] => {
  const result: string[] = []
  const regex = /[A-Za-z0-9_'’.\-]+|[\u4e00-\u9fa5]|\s+|[^\s]/g
  const matches = text.match(regex) ?? []
  matches.forEach((item) => result.push(item))
  return result
}

const diffTokens = (left: string[], right: string[]): Token[] => {
  const n = left.length
  const m = right.length
  // LCS 动态规划表（滑动数组省内存，回溯时按需重算）
  const table: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      table[i][j] = left[i] === right[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  const out: Token[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (left[i] === right[j]) {
      out.push({ type: 'same', text: left[i] })
      i += 1
      j += 1
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      out.push({ type: 'del', text: left[i] })
      i += 1
    } else {
      out.push({ type: 'add', text: right[j] })
      j += 1
    }
  }
  while (i < n) {
    out.push({ type: 'del', text: left[i] })
    i += 1
  }
  while (j < m) {
    out.push({ type: 'add', text: right[j] })
    j += 1
  }
  return out
}

export default function TextDiffWordTool() {
  const [left, setLeft] = useState('这个工具可以把两段文案按词对比，方便看出一句话被改动了哪些地方。')
  const [right, setRight] = useState('这个工具能把两段文案按词语对比，便于看清一句话到底改了什么地方，以及新增的内容。')

  const out = useMemo(() => {
    const a = tokenize(left)
    const b = tokenize(right)
    if (a.length * b.length > 4_000_000) return { tokens: [] as Token[], stats: '文本过长（超过约 2000 字符），请分段对比', text: '' }
    const tokens = diffTokens(a, b)
    const adds = tokens.filter((t) => t.type === 'add').map((t) => t.text).join('')
    const dels = tokens.filter((t) => t.type === 'del').map((t) => t.text).join('')
    const stats = `相同 ${tokens.filter((t) => t.type === 'same').length} 词 · 删除 ${dels.length} 字符 · 新增 ${adds.length} 字符`
    const text = tokens
      .map((token) => (token.type === 'same' ? token.text : token.type === 'del' ? `[-${token.text}-]` : `{+${token.text}+}`))
      .join('')
    return { tokens, stats, text }
  }, [left, right])

  return (
    <ToolLayout title="逐词文本对比" description="按行对比看不出「同一行里改了三个字」，逐词对比才能把改写点单独拎出来">
      <Panel title="两段文本">
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="原文" hint="旧版本 / 修改前">
            <TextBox value={left} onChange={setLeft} rows={6} />
          </Field>
          <Field label="新文" hint="新版本 / 修改后">
            <TextBox value={right} onChange={setRight} rows={6} />
          </Field>
        </div>
        <p className="faint mono" style={{ marginTop: 10, fontSize: 13 }}>{out.stats}</p>
      </Panel>

      <Panel title="对比结果">
        <div
          style={{
            lineHeight: 2,
            fontSize: 14.5,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            padding: '12px 14px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-2)',
            minHeight: 120,
          }}
        >
          {out.tokens.map((token, index) => {
            if (token.type === 'same') return <span key={index}>{token.text}</span>
            if (token.type === 'del') {
              return (
                <span
                  key={index}
                  style={{
                    background: 'color-mix(in srgb, var(--danger) 22%, transparent)',
                    color: 'var(--danger)',
                    textDecoration: 'line-through',
                    borderRadius: 3,
                  }}
                >
                  {token.text}
                </span>
              )
            }
            return (
              <span
                key={index}
                style={{
                  background: 'color-mix(in srgb, var(--success) 22%, transparent)',
                  color: 'var(--success)',
                  borderRadius: 3,
                }}
              >
                {token.text}
              </span>
            )
          })}
        </div>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          中文按单字切分（中文没有空格，按词切会失真），英文与数字按词切分；标点独立成词，所以改一个逗号也会被标出来。
        </p>
      </Panel>

      <Panel title="diff 标记（可提交给审阅工具）">
        <ResultBox value={out.text} rows={6} />
      </Panel>
    </ToolLayout>
  )
}
