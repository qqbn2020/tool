import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, Select, TextBox } from '../../shared/components/Controls'

type Direction = 's2t' | 't2s'
type Variant = '通用' | '台湾' | '香港'

const PAIRS: Record<Variant, { from: string; to: string }> = {
  通用: { from: 'cn', to: 't' },
  台湾: { from: 'cn', to: 'tw' },
  香港: { from: 'cn', to: 'hk' },
}

export default function ChineseConvertTool() {
  const [input, setInput] = useState('')
  const [direction, setDirection] = useState<Direction>('s2t')
  const [variant, setVariant] = useState<Variant>('通用')
  const [error, setError] = useState('')

  const [result, setResult] = useState('')

  const convert = async () => {
    if (!input.trim()) {
      setError('请输入要转换的文本')
      return
    }
    setError('')
    try {
      const OpenCC = (await import('opencc-js')).default
      let converter: (text: string) => string
      if (direction === 's2t') {
        const pair = PAIRS[variant]
        converter = OpenCC.Converter({ from: pair.from, to: pair.to })
      } else {
        // 繁体 → 简体，按来源地区反向
        const fromMap: Record<Variant, string> = { 通用: 't', 台湾: 'tw', 香港: 'hk' }
        converter = OpenCC.Converter({ from: fromMap[variant], to: 'cn' })
      }
      setResult(converter(input))
    } catch (err) {
      setError(err instanceof Error ? err.message : '转换失败')
    }
  }

  return (
    <ToolLayout title="简体繁体转换" description="简体中文与繁体中文互转，可选大陆 / 台湾 / 香港用词。转换在本地使用 opencc-js 词典完成，文本不上传">
      <Panel title="输入文本">
        <TextBox value={input} onChange={setInput} rows={8} placeholder="粘贴要转换的中文文本…" mono={false} />
        <div className="row" style={{ gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
          <Segmented
            value={direction}
            onChange={setDirection}
            options={[{ value: 's2t', label: '简 → 繁' }, { value: 't2s', label: '繁 → 简' }]}
          />
          <Select
            value={variant}
            onChange={(v) => setVariant(v as Variant)}
            options={[
              { value: '通用', label: '通用' },
              { value: '台湾', label: '台湾用词' },
              { value: '香港', label: '香港用词' },
            ]}
            ariaLabel="用词地区"
          />
          <Button onClick={() => void convert()} disabled={!input.trim()}>转换</Button>
          <Button variant="ghost" onClick={() => { setInput(''); setResult('') }}>清空</Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="转换结果">
        <ResultBox value={result} rows={8} />
      </Panel>
    </ToolLayout>
  )
}
