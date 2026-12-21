import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Select, TextBox } from '../../shared/components/Controls'

type Tone = 'symbol' | 'num' | 'none'

export default function PinyinTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [tone, setTone] = useState<Tone>('symbol')
  const [firstLetter, setFirstLetter] = useState(false)
  const [error, setError] = useState('')

  const convert = async () => {
    if (!input.trim()) {
      setError('请输入汉字')
      return
    }
    setError('')
    try {
      const { pinyin } = await import('pinyin-pro')
      if (firstLetter) {
        const arr = pinyin(input, { pattern: 'first', toneType: 'none', type: 'array' })
        setResult(arr.join(' '))
      } else {
        setResult(pinyin(input, { toneType: tone, type: 'string' }))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  return (
    <ToolLayout title="汉字转拼音" description="把汉字转换成拼音，支持声调、数字声调、无声调与首字母模式。使用 pinyin-pro 在本地完成，文本不上传">
      <Panel title="输入汉字">
        <TextBox value={input} onChange={setInput} rows={7} placeholder="输入要转换的汉字…" mono={false} />
        <div className="row" style={{ gap: 12, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Select
            value={tone}
            onChange={(v) => setTone(v as Tone)}
            options={[
              { value: 'symbol', label: '声调符号（mā）' },
              { value: 'num', label: '数字声调（ma1）' },
              { value: 'none', label: '无声调（ma）' },
            ]}
            ariaLabel="声调格式"
          />
          <label className="row faint" style={{ gap: 6, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={firstLetter} onChange={(e) => setFirstLetter(e.target.checked)} />
            仅输出首字母
          </label>
          <Button onClick={() => void convert()} disabled={!input.trim()}>转换</Button>
          <Button variant="ghost" onClick={() => { setInput(''); setResult('') }}>清空</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="拼音结果">
        <ResultBox value={result} rows={7} />
      </Panel>
    </ToolLayout>
  )
}
