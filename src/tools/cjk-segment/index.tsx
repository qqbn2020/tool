import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { wordFrequencies } from '../../shared/runtime/wordFreq'

const SAMPLE = '国产大模型在 2026 年迎来密集更新，推理成本继续下降。大模型落地的关键不是参数规模，而是推理成本和场景适配。'

export default function CjkSegmentTool() {
  const [text, setText] = useState(SAMPLE)
  const [minLength, setMinLength] = useState('2')
  const [limit, setLimit] = useState('40')
  const toast = useToast()

  const words = useMemo(
    () => wordFrequencies(text, Math.max(1, Number(minLength) || 2), Math.min(200, Math.max(5, Number(limit) || 40))),
    [text, minLength, limit],
  )

  const table = words.map((w, i) => `${String(i + 1).padStart(2, '0')}. ${w.word}\t${w.count}`).join('\n')
  const total = words.reduce((n, w) => n + w.count, 0)

  return (
    <ToolLayout description="用浏览器内置的 Intl.Segmenter 做中文分词与词频统计，不依赖云端接口，长文本也在本地瞬间算完">
      <Panel title="文本">
        <TextBox value={text} onChange={setText} rows={8} mono={false} placeholder="粘贴中文文本…" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="最短词长" hint="设为 2 可过滤单字噪词">
            <Select
              value={minLength}
              onChange={setMinLength}
              options={[{ value: '1', label: '1 个字' }, { value: '2', label: '2 个字（推荐）' }, { value: '3', label: '3 个字' }]}
              ariaLabel="最短词长"
            />
          </Field>
          <Field label="最多列出">
            <Input type="number" value={limit} onChange={setLimit} min={5} max={200} />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          <Button variant="ghost" disabled={!table} onClick={() => { void navigator.clipboard.writeText(table); toast('词表已复制', 'success') }}>复制词表</Button>
          <Button variant="ghost" disabled={!table} onClick={() => {
            const blob = new Blob([`词\t次数\n${words.map((w) => `${w.word}\t${w.count}`).join('\n')}`], { type: 'text/tab-separated-values;charset=utf-8' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = 'word-frequency.tsv'
            a.click()
            setTimeout(() => URL.revokeObjectURL(url), 1000)
            toast('已下载 TSV', 'success')
          }}>下载 TSV</Button>
        </div>
      </Panel>

      {words.length > 0 && (
        <Panel title="词频结果" action={<span className="chip">{words.length} 个词 · 共 {total} 次</span>}>
          <ResultBox value={table} rows={Math.min(words.length + 1, 18)} />
          <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
            分词结果取决于浏览器自带词典，与结巴等专业分词器会有差异；专有名词可能被拆开，可把「最短词长」设为 1 观察。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
