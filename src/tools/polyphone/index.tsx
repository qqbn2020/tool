import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

const COMMON: { char: string; readings: string[] }[] = [
  { char: '行', readings: ['xíng（行走、行为）', 'háng（银行、行业）'] },
  { char: '长', readings: ['cháng（长短、长期）', 'zhǎng（长大、校长）'] },
  { char: '重', readings: ['zhòng（重要、重量）', 'chóng（重复、重庆）'] },
  { char: '发', readings: ['fā（发现、出发）', 'fà（头发、理发）'] },
  { char: '好', readings: ['hǎo（好人、好看）', 'hào（爱好、好学）'] },
  { char: '还', readings: ['hái（还有、还是）', 'huán（归还、还钱）'] },
  { char: '的', readings: ['de（我的书）', 'dí（的确）', 'dì（目的）'] },
  { char: '觉', readings: ['jué（觉得、感觉）', 'jiào（睡觉）'] },
  { char: '为', readings: ['wéi（作为、认为）', 'wèi（为了、因为）'] },
  { char: '处', readings: ['chǔ（处理、相处）', 'chù（到处、好处）'] },
  { char: '地', readings: ['dì（土地、地方）', 'de（慢慢地走）'] },
  { char: '得', readings: ['dé（得到）', 'de（跑得快）', 'děi（得走了）'] },
  { char: '着', readings: ['zhe（看着）', 'zháo（着急、着火）', 'zhuó（着装）', 'zhāo（着数）'] },
  { char: '和', readings: ['hé（和平）', 'hè（附和）', 'huó（和面）', 'huò（和药）', 'hú（和牌）'] },
  { char: '数', readings: ['shù（数字、数学）', 'shǔ（数数、数落）', 'shuò（数见不鲜）'] },
  { char: '差', readings: ['chā（差别、差距）', 'chà（差不多、差劲）', 'chāi（出差、差事）', 'cī（参差）'] },
  { char: '分', readings: ['fēn（分开、分数）', 'fèn（水分、身份）'] },
  { char: '少', readings: ['shǎo（多少、减少）', 'shào（少年、少爷）'] },
  { char: '教', readings: ['jiāo（教书）', 'jiào（教育、教师）'] },
  { char: '乐', readings: ['lè（快乐）', 'yuè（音乐、乐器）'] },
  { char: '空', readings: ['kōng（空气、天空）', 'kòng（空白、空闲）'] },
  { char: '便', readings: ['biàn（方便、便利）', 'pián（便宜）'] },
  { char: '了', readings: ['le（完了）', 'liǎo（了解、了不起）'] },
  { char: '只', readings: ['zhī（一只鸟、船只）', 'zhǐ（只有、只是）'] },
  { char: '干', readings: ['gān（干净、干燥）', 'gàn（干活、干部）'] },
  { char: '没', readings: ['méi（没有、没事）', 'mò（淹没、没收）'] },
  { char: '系', readings: ['xì（关系、系统）', 'jì（系鞋带）'] },
  { char: '查', readings: ['chá（检查、调查）', 'zhā（姓查）'] },
  { char: '识', readings: ['shí（认识、知识）', 'zhì（标识、款识）'] },
  { char: '血', readings: ['xuè（血液、血压）', 'xiě（流血了）'] },
]

interface Reading {
  char: string
  readings: string[]
}

export default function PolyphoneTool() {
  const [text, setText] = useState('银行行长去拜访行长')
  const [result, setResult] = useState<Reading[]>([])
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')

  const analyze = async () => {
    if (!text.trim()) return
    setBusy(true)
    try {
      const { pinyin } = await import('pinyin-pro')
      const chars = text.split('').filter((char) => /[\u4e00-\u9fa5]/.test(char))
      const inContext = pinyin(chars.join(''), { type: 'array', toneType: 'symbol' }) as string[]
      const out: Reading[] = chars.map((char, index) => {
        const all = pinyin(char, { multiple: true, type: 'array', toneType: 'symbol' })
        const flat = Array.isArray(all[0]) ? (all[0] as string[]) : (all as string[])
        const first = inContext[index] || flat[0]
        const rest = flat.filter((item) => item !== first)
        return { char, readings: [first].concat(rest) }
      })
      setResult(out)
    } finally {
      setBusy(false)
    }
  }

  const filtered = COMMON.filter((item) => {
    if (!query.trim()) return true
    return item.char === query.trim() || item.readings.some((reading) => reading.includes(query.trim()))
  })

  return (
    <ToolLayout description="输入词语自动标出每个字的读音，并列出多音字的全部读音，附常用多音字对照表">
      <Panel title="读音分析">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="输入包含多音字的词语或句子"
            aria-label="待分析文本"
            style={{ flex: 1, minWidth: 260, padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
          />
          <Button onClick={() => void analyze()} disabled={busy}>{busy ? '分析中…' : '分析读音'}</Button>
        </div>
        {result.length > 0 && (
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {result.map((item, index) => {
              const multi = item.readings.length > 1
              return (
                <div
                  key={item.char + index}
                  className="stack"
                  style={{
                    alignItems: 'center',
                    gap: 2,
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: multi ? '1px solid var(--accent)' : '1px solid var(--border)',
                    background: multi ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'var(--surface-2)',
                    minWidth: 68,
                  }}
                >
                  <span style={{ fontSize: 20 }}>{item.char}</span>
                  <span className="mono" style={{ fontSize: 12 }}>{item.readings[0]}</span>
                  {multi && <span className="faint" style={{ fontSize: 10.5, textAlign: 'center', lineHeight: 1.4 }}>还读 {item.readings.slice(1).join(' / ')}</span>}
                </div>
              )
            })}
          </div>
        )}
      </Panel>

      <Panel title="常用多音字表">
        <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索字或读音"
            aria-label="搜索多音字"
            style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 220 }}
          />
          <span className="chip">{filtered.length} 条</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 70 }}>字</th>
              <th>读音与用法</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.char}>
                <td style={{ fontSize: 18 }}>{item.char}</td>
                <td style={{ fontSize: 13, lineHeight: 1.9 }}>{item.readings.join('；')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
