import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, TextBox } from '../../shared/components/Controls'

const SAMPLE = `短视频平台的推荐算法一直是个黑箱。它不公开权重，也不解释为什么这两条视频会被放在一起。
创作者能做的，只有不断试。标题改一版，封面换一张，前五秒重新剪一遍，然后等数据回来。这个过程很像在黑暗里摸开关，你知道房间里一定有灯，但不确定哪一面墙上才有。
有意思的是，真正跑出来的内容往往不是最用心的那条。它可能只是刚好踩中了某个时间点，某群人的情绪，或者某个还没被写进选题库的关键词。
所以与其盯着算法猜，不如把注意力放回内容本身：说清一件事，给足信息，让读者愿意读完。这件事很难被算法影响，也很难被算法替代。`

const CN = /[\u4e00-\u9fa5]/g
const EN_WORD = /[A-Za-z][A-Za-z'-]*/g

function analyze(text: string) {
  const paragraphs = text.split(/\n+/).map(line => line.trim()).filter(Boolean)
  const sentences = text
    .split(/[。！？!?；;\n]+/)
    .map(item => item.trim())
    .filter(item => item.replace(/[\s\p{P}]/gu, '').length > 0)
  const lengths = sentences.map(item => (item.match(CN)?.length ?? 0) + (item.match(EN_WORD)?.length ?? 0))
  const total = lengths.reduce((sum, value) => sum + value, 0)
  const avg = lengths.length ? total / lengths.length : 0
  const sorted = [...lengths].sort((a, b) => a - b)
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0
  const longCount = lengths.filter(value => value > 40).length
  const veryLong = lengths.filter(value => value > 60).length
  const shortCount = lengths.filter(value => value <= 15).length
  const variance = lengths.length ? lengths.reduce((sum, value) => sum + (value - avg) ** 2, 0) / lengths.length : 0
  const cnCount = text.match(CN)?.length ?? 0
  const words = text.match(EN_WORD)?.length ?? 0
  const punctuation = text.match(/[，。！？；：、,.;:!?]/g)?.length ?? 0
  const paraAvg = paragraphs.length ? paragraphs.reduce((sum, p) => sum + p.length, 0) / paragraphs.length : 0
  const score = Math.round(
    Math.max(
      0,
      Math.min(
        100,
        100 -
          Math.max(0, avg - 22) * 1.8 -
          (longCount / Math.max(1, lengths.length)) * 45 -
          Math.max(0, paraAvg - 120) * 0.15 +
          Math.min(12, shortCount * 1.5)
      )
    )
  )
  const grade = score >= 85 ? '很适合手机阅读' : score >= 70 ? '基本通顺，可再拆句' : score >= 55 ? '偏密集，建议拆段拆句' : '阅读负担重，需要重写句子'
  const longest = sentences.length ? sentences.reduce((a, b) => ((a.match(CN)?.length ?? 0) >= (b.match(CN)?.length ?? 0) ? a : b)) : ''
  return {
    paragraphs: paragraphs.length,
    sentences: sentences.length,
    total,
    avg,
    median,
    longest,
    longCount,
    veryLong,
    shortCount,
    sd: Math.sqrt(variance),
    cnCount,
    words,
    punctuation,
    paraAvg,
    score,
    grade,
    minutes: total / 400,
  }
}

export default function ReadabilityTool() {
  const [text, setText] = useState(SAMPLE)

  const result = useMemo(() => analyze(text), [text])

  const report = useMemo(
    () =>
      [
        `可读性得分：${result.score} / 100（${result.grade}）`,
        `段落 ${result.paragraphs} 个，句子 ${result.sentences} 句`,
        `总字数约 ${result.total}（汉字 ${result.cnCount}，英文词 ${result.words}），标点 ${result.punctuation} 个`,
        `平均句长 ${result.avg.toFixed(1)} 字，中位句长 ${result.median} 字，句长标准差 ${result.sd.toFixed(1)}`,
        `超过 40 字的长句 ${result.longCount} 句，其中超 60 字 ${result.veryLong} 句；15 字以内短句 ${result.shortCount} 句`,
        `平均段长 ${result.paraAvg.toFixed(0)} 字符`,
        `预计阅读时长约 ${result.minutes.toFixed(1)} 分钟（按每分钟 400 字）`,
        '',
        `最长的一句（${(result.longest.match(CN)?.length ?? 0)} 字）：`,
        result.longest,
      ].join('\n'),
    [result]
  )

  return (
    <ToolLayout
      title="中文可读性分析"
      description="看清稿子为什么读着累：句太长、段太满还是长短节奏没变化"
    >
      <Panel title="正文">
        <Field label="粘贴稿件" hint="按换行分段，按。！？；分句">
          <TextBox value={text} onChange={setText} rows={12} />
        </Field>
      </Panel>

      <Panel title="核心指标" action={<span className="chip">{result.score} 分 · {result.grade}</span>}>
        <div className="grid2">
          <table className="data-table">
            <tbody>
              <tr>
                <th>平均句长</th>
                <td className="mono">{result.avg.toFixed(1)} 字</td>
              </tr>
              <tr>
                <th>中位句长</th>
                <td className="mono">{result.median} 字</td>
              </tr>
              <tr>
                <th>句长标准差</th>
                <td className="mono">{result.sd.toFixed(1)}</td>
              </tr>
              <tr>
                <th>长句占比</th>
                <td className="mono">{((result.longCount / Math.max(1, result.sentences)) * 100).toFixed(1)}%</td>
              </tr>
            </tbody>
          </table>
          <table className="data-table">
            <tbody>
              <tr>
                <th>段落数</th>
                <td className="mono">{result.paragraphs}</td>
              </tr>
              <tr>
                <th>平均段长</th>
                <td className="mono">{result.paraAvg.toFixed(0)} 字符</td>
              </tr>
              <tr>
                <th>总字数</th>
                <td className="mono">{result.total}</td>
              </tr>
              <tr>
                <th>阅读时长</th>
                <td className="mono">{result.minutes.toFixed(1)} 分钟</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="诊断结论">
        <ResultBox value={report} rows={11} />
      </Panel>

      <Panel title="改稿清单">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>平均句长控制在 15–25 字最舒服，超过 30 字就要考虑断句。</li>
          <li>长句不必全删，但一段里最好只留一句长的，其余短句收尾更有节奏。</li>
          <li>句长标准差太低说明句子一样长，读起来像念稿；高低起伏才有口语感。</li>
          <li>手机屏幕上一段 3–5 行最合适，平均段长超过 120 字符就该拆。</li>
          <li>「得分」是本工具的综合启发式估算，只用于横向比较自己的稿子，不代表任何学术指标。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
