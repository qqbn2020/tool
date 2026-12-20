import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const plainCollator = new Intl.Collator(undefined, { sensitivity: 'base' })

export default function NaturalSortTool() {
  const [input, setInput] = useState('file10.txt\nfile2.txt\nfile1.txt\n第10章.md\n第2章.md\nimg_003.png\nimg_12.png\nIMG_002.png')
  const [mode, setMode] = useState<'natural' | 'plain'>('natural')
  const [desc, setDesc] = useState(false)
  const [dedupe, setDedupe] = useState(false)
  const toast = useToast()

  const result = useMemo(() => {
    let lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean)
    if (dedupe) {
      const seen = new Set<string>()
      lines = lines.filter(l => {
        const k = l.toLowerCase()
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
    }
    const sorted = [...lines].sort((a, b) => (mode === 'natural' ? collator.compare(a, b) : plainCollator.compare(a, b)))
    if (desc) sorted.reverse()
    const plain = [...lines].sort((a, b) => plainCollator.compare(a, b))
    const diff = sorted.filter((v, i) => v !== (desc ? [...plain].reverse()[i] : plain[i])).length
    return { sorted, diff, count: sorted.length }
  }, [input, mode, desc, dedupe])

  return (
    <ToolLayout title="自然排序" description="按人类阅读习惯排序，file2 会排在 file10 前面，可与普通字典序对比差异。">
      <Panel title="排序方式">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'natural' | 'plain')}
          options={[
            { value: 'natural', label: '自然排序（数字按大小）' },
            { value: 'plain', label: '字典序（逐字符比较）' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <Button variant={desc ? 'primary' : 'ghost'} onClick={() => setDesc(v => !v)}>倒序：{desc ? '开' : '关'}</Button>
          <Button variant={dedupe ? 'primary' : 'ghost'} onClick={() => setDedupe(v => !v)}>忽略大小写去重：{dedupe ? '开' : '关'}</Button>
        </div>
      </Panel>

      <Panel title="待排序内容">
        <TextBox value={input} onChange={setInput} rows={10} placeholder="每行一项" />
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{result.count} 项</span>
          <span className="chip mono">与字典序差异 {result.diff} 处</span>
        </div>
      </Panel>

      <Panel
        title="排序结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.sorted.join('\n'))
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.sorted.join('\n')} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>自然排序基于浏览器内置的 Intl.Collator（numeric: true），不引入任何库。</li>
          <li>字典序下 file10 会排在 file2 前面，因为逐字符比较时 '1' 小于 '2'。</li>
          <li>排序对中文按拼音/笔画取决于系统 locale，同一份数据在不同浏览器可能略有差异。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
