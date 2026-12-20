import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const STOP = new Set('的了是在和有就不都一这那也要我你他她它我们你们他们一些可以如果因为所以但是而且或者已经还是这个那个没有自己什么怎么这样那样对于通过进行以及'.split(''))

const splitSentences = (text: string): string[] =>
  text
    .replace(/\r/g, '')
    .split(/(?<=[。！？!?；;])|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0)

const bigrams = (text: string): string[] => {
  const clean = text.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, ' ')
  const words = clean.split(/\s+/).filter(Boolean)
  const out: string[] = []
  for (const word of words) {
    if (/^[a-zA-Z0-9]+$/.test(word)) {
      out.push(word.toLowerCase())
      continue
    }
    for (let index = 0; index + 1 < word.length; index++) {
      const pair = word.slice(index, index + 2)
      if ([...pair].some((char) => STOP.has(char))) continue
      out.push(pair)
    }
  }
  return out
}

export default function TextSummaryTool() {
  const [raw, setRaw] = useState(
    '前端工具箱的核心是「离线可用」。所有计算都在浏览器本地完成，不经过任何服务器。\n' +
      '本地完成意味着数据不外传，但代价是不能依赖大模型与在线词典。\n' +
      '因此这里的工具都只做确定性计算：编码转换、数学运算、格式校验、文本处理。\n' +
      '需要联网的条目一律不做，宁可少一个工具，也不让用户的数据离开本机。\n' +
      '如果某个需求必须联网，正确做法是明确告知，而不是偷偷上传。\n',
  )
  const [count, setCount] = useState('3')
  const toast = useToast()

  const out = useMemo(() => {
    const sentences = splitSentences(raw)
    if (sentences.length === 0)
      return {
        sentences: [] as { index: number; text: string; score: number }[],
        picks: [] as { index: number; text: string; score: number }[],
        summary: '',
        ratio: 0,
        error: '没有可分析的句子',
      }
    const frequencies = new Map<string, number>()
    for (const pair of bigrams(raw)) frequencies.set(pair, (frequencies.get(pair) ?? 0) + 1)
    const scored = sentences.map((sentence, index) => {
      const pairs = bigrams(sentence)
      const unique = new Set(pairs)
      let score = 0
      for (const pair of unique) score += frequencies.get(pair) ?? 0
      const normalized = pairs.length > 0 ? score / Math.sqrt(pairs.length) : 0
      return { index, text: sentence, score: Number(normalized.toFixed(3)) }
    })
    const limit = Math.max(1, Math.min(sentences.length, Number(count) || 3))
    const picks = [...scored].sort((left, right) => right.score - left.score).slice(0, limit).sort((left, right) => left.index - right.index)
    const summary = picks.map((item) => item.text).join('')
    const ratio = raw.length > 0 ? summary.length / raw.length : 0
    return { sentences: scored, picks, summary, ratio, error: '' }
  }, [raw, count])

  return (
    <ToolLayout title="文本摘要" description="按词频给每句打分，抽出最关键的几句——纯统计，不需要模型也不需要联网">
      <Panel
        title="原文"
        action={
          <Button variant="ghost" onClick={() => out.summary && copyText(out.summary).then((ok) => toast(ok ? '已复制摘要' : '复制失败', ok ? 'success' : 'error'))}>
            复制摘要
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={9} placeholder="粘贴一段中文文本" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="摘要句数" inline hint={`原文共 ${out.sentences.length} 句`}>
            <Input value={count} onChange={setCount} type="number" min={1} max={20} ariaLabel="摘要句数" />
          </Field>
          <span className="faint">压缩到原文的 {(out.ratio * 100).toFixed(0)}%</span>
        </div>
      </Panel>

      <Panel title="摘要">
        {out.error ? (
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        ) : (
          <div style={{ lineHeight: 1.9, fontSize: 14 }}>{out.summary}</div>
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          句子按「词频累加 ÷ √句长」打分，长句不会因为词多就占便宜；选中后仍按原文顺序输出，读起来才连贯。
        </p>
      </Panel>

      {out.sentences.length > 0 && (
        <Panel title="逐句得分">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>#</th>
                <th style={{ width: 90 }}>得分</th>
                <th>句子</th>
              </tr>
            </thead>
            <tbody>
              {out.sentences.map((item) => {
                const picked = out.picks.some((pick) => pick.index === item.index)
                return (
                  <tr key={item.index}>
                    <td className="faint">{item.index + 1}</td>
                    <td className="mono">{item.score}{picked ? ' ✓' : ''}</td>
                    <td className={picked ? '' : 'faint'}>{item.text}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
