import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const STOP_WORDS = new Set(
  'a an the and or but if then than that this these those of in on at to for from by with as is are was were be been being it its i you he she they we my your his her their not no so do does did have has had will would can could should may might must about into over after before more most other some such only own same too very just also'.split(
    ' ',
  ),
)

type Mode = 'word' | 'bigram' | 'char'

export default function WordFreqTool() {
  const [raw, setRaw] = useState(
    '前端工具箱的核心是「离线可用」。前端工具箱不联网，所有计算在本地完成；本地完成意味着数据不外传。',
  )
  const [mode, setMode] = useState<Mode>('bigram')
  const [ignoreStop, setIgnoreStop] = useState<'on' | 'off'>('on')
  const [topN, setTopN] = useState('30')
  const toast = useToast()

  const rows = useMemo(() => {
    const counts = new Map<string, number>()
    const add = (key: string) => {
      if (!key) return
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    if (mode === 'word') {
      const words = raw.toLowerCase().match(/[a-z][a-z'-]*/g) ?? []
      for (const word of words) {
        if (ignoreStop === 'on' && STOP_WORDS.has(word)) continue
        add(word)
      }
    } else if (mode === 'char') {
      const chars = raw.replace(/[\s\p{P}]/gu, '')
      for (const char of chars) add(char)
    } else {
      const tokens = raw.match(/[\u4e00-\u9fa5]+|[a-zA-Z]+/g) ?? []
      for (const token of tokens) {
        if (/^[a-zA-Z]+$/.test(token)) {
          if (!(ignoreStop === 'on' && STOP_WORDS.has(token.toLowerCase()))) add(token.toLowerCase())
          continue
        }
        for (let index = 0; index + 1 < token.length; index++) {
          const bigram = token.slice(index, index + 2)
          if (bigram.length === 2) add(bigram)
        }
      }
    }
    const list = [...counts.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    const total = list.reduce((acc, [, value]) => acc + value, 0)
    const limit = Math.max(1, Math.min(300, Number(topN) || 30))
    return { list: list.slice(0, limit), distinct: list.length, total }
  }, [raw, mode, ignoreStop, topN])

  const text = rows.list.map(([word, count], index) => `${index + 1}\t${word}\t${count}`).join('\n')

  return (
    <ToolLayout title="词频统计" description="英文按单词、中文按相邻两字切分，快速看出文本在反复讲什么">
      <Panel
        title="文本"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'bigram', label: '中文二字组' },
              { value: 'word', label: '英文单词' },
              { value: 'char', label: '单字' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={7} placeholder="粘贴待分析的中文或英文文本" />
        <div className="row" style={{ marginTop: 12, gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="显示前 N 条" inline>
            <Input value={topN} onChange={setTopN} type="number" min={1} max={300} ariaLabel="显示条数" />
          </Field>
          <Segmented
            value={ignoreStop}
            onChange={setIgnoreStop}
            options={[
              { value: 'on', label: '过滤停用词' },
              { value: 'off', label: '全部保留' },
            ]}
          />
          <Button variant="ghost" onClick={() => copyText(text).then((ok) => toast(ok ? '已复制（可直接贴进表格）' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          中文没有内置词典，这里用相邻两字（二元组）近似切词，够看清高频词组；需要精确分词得引入词库，本工具不联网所以不带。
        </p>
      </Panel>

      <Panel title={`结果（不同项 ${rows.distinct}，词元总数 ${rows.total}）`}>
        {rows.list.length === 0 ? (
          <p className="faint">没有可统计的内容。</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 70 }}>#</th>
                <th>词 / 字组</th>
                <th style={{ width: 110 }}>次数</th>
                <th style={{ width: 220 }}>占比</th>
              </tr>
            </thead>
            <tbody>
              {rows.list.map(([word, count], index) => {
                const percent = rows.total > 0 ? (count / rows.total) * 100 : 0
                return (
                  <tr key={word}>
                    <td className="faint">{index + 1}</td>
                    <td className="mono">{word}</td>
                    <td className="mono">{count}</td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ flex: 1, height: 6, borderRadius: 999, background: 'var(--surface-3)', overflow: 'hidden' }}>
                          <span style={{ display: 'block', height: '100%', width: `${Math.min(100, percent * 3)}%`, background: 'var(--accent)' }} />
                        </span>
                        <span className="mono faint" style={{ fontSize: 11.5, width: 46, textAlign: 'right' }}>
                          {percent.toFixed(1)}%
                        </span>
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Panel>
    </ToolLayout>
  )
}
