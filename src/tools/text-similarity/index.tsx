import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, TextBox } from '../../shared/components/Controls'

const levenshtein = (a: string, b: string): number => {
  const n = a.length
  const m = b.length
  if (n === 0) return m
  if (m === 0) return n
  let prev = Array.from({ length: m + 1 }, (_, i) => i)
  for (let i = 1; i <= n; i += 1) {
    const cur = [i]
    for (let j = 1; j <= m; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[m]
}

const bigrams = (text: string) => {
  const clean = text.replace(/\s+/g, '')
  const set = new Set<string>()
  for (let i = 0; i < clean.length - 1; i += 1) set.add(clean.slice(i, i + 2))
  return set
}

const jaccard = (a: Set<string>, b: Set<string>) => {
  if (a.size === 0 && b.size === 0) return 1
  let inter = 0
  a.forEach((item) => {
    if (b.has(item)) inter += 1
  })
  return inter / (a.size + b.size - inter)
}

const tokens = (text: string) => text.toLowerCase().match(/[a-z0-9]+|[\u4e00-\u9fa5]/g) ?? []

const cosine = (a: string[], b: string[]) => {
  const freqA = new Map<string, number>()
  const freqB = new Map<string, number>()
  a.forEach((token) => freqA.set(token, (freqA.get(token) ?? 0) + 1))
  b.forEach((token) => freqB.set(token, (freqB.get(token) ?? 0) + 1))
  let dot = 0
  freqA.forEach((count, token) => {
    dot += count * (freqB.get(token) ?? 0)
  })
  const norm = (map: Map<string, number>) => Math.sqrt([...map.values()].reduce((acc, value) => acc + value * value, 0))
  const denom = norm(freqA) * norm(freqB)
  return denom === 0 ? 0 : dot / denom
}

export default function TextSimilarityTool() {
  const [left, setLeft] = useState('这款工具可以把两段文案按词对比，方便看出改了哪些地方。')
  const [right, setRight] = useState('这个工具能把两段文案逐词对比，便于看清具体改了什么地方，以及新增了哪些内容。')

  const out = useMemo(() => {
    const distance = levenshtein(left, right)
    const maxLen = Math.max(left.length, right.length) || 1
    const editSim = 1 - distance / maxLen
    const jac = jaccard(bigrams(left), bigrams(right))
    const cos = cosine(tokens(left), tokens(right))
    const verdict = (value: number) =>
      value >= 0.95 ? '几乎一致' : value >= 0.8 ? '高度相似（疑似改写）' : value >= 0.5 ? '部分相似' : value >= 0.2 ? '弱相关' : '基本无关'
    return {
      distance,
      editSim,
      jac,
      cos,
      verdict,
      text: `编辑距离：${distance}（相似度 ${(editSim * 100).toFixed(1)}%）— ${verdict(editSim)}
二元组 Jaccard：${(jac * 100).toFixed(1)}%
词频余弦：${(cos * 100).toFixed(1)}%

口径说明：
  · 编辑距离按字符算，逐字改动最敏感，适合校对
  · Jaccard 看二元组重合，抗语序变化，适合查重
  · 余弦看词频分布，长文更稳定，适合主题相近度`,
    }
  }, [left, right])

  const rows = [
    { name: '编辑距离相似度', value: out.editSim, note: `${out.distance} 次增删改` },
    { name: '二元组 Jaccard', value: out.jac, note: '抗语序变化' },
    { name: '词频余弦', value: out.cos, note: '看主题分布' },
  ]

  return (
    <ToolLayout title="文本相似度" description="三种算法各有脾气：改几个字编辑距离就掉，抄整段但换语序 Jaccard 仍很高，长文用余弦最稳">
      <Panel title="两段文本">
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="文本 A">
            <TextBox value={left} onChange={setLeft} rows={6} />
          </Field>
          <Field label="文本 B">
            <TextBox value={right} onChange={setRight} rows={6} />
          </Field>
        </div>
      </Panel>

      <Panel title="相似度">
        {rows.map((row) => (
          <div key={row.name} style={{ marginBottom: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', fontSize: 13.5 }}>
              <span>{row.name}<span className="faint"> · {row.note}</span></span>
              <span className="mono" style={{ fontWeight: 600 }}>{(row.value * 100).toFixed(1)}%</span>
            </div>
            <div style={{ height: 8, background: 'var(--surface-3)', borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, row.value * 100))}%`,
                  height: '100%',
                  background: 'var(--accent)',
                }}
              />
            </div>
          </div>
        ))}
        <div className="chip chip-ok">{out.verdict(out.editSim)}</div>
      </Panel>

      <Panel title="明细">
        <ResultBox value={out.text} rows={9} />
      </Panel>
    </ToolLayout>
  )
}
