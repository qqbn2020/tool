import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { cached, fetchJson } from '../../shared/lib/fetch-json'

const LANGS = [
  { value: 'zh-CN', label: '中文（简体）' },
  { value: 'en', label: '英语' },
  { value: 'ja', label: '日语' },
  { value: 'ko', label: '韩语' },
  { value: 'fr', label: '法语' },
  { value: 'de', label: '德语' },
  { value: 'es', label: '西班牙语' },
  { value: 'ru', label: '俄语' },
]

export default function TranslateTool() {
  const [input, setInput] = useState('')
  const [from, setFrom] = useState('zh-CN')
  const [to, setTo] = useState('en')
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const translate = async () => {
    if (!input.trim()) {
      setError('请输入要翻译的文本')
      return
    }
    if (from === to) {
      setError('源语言和目标语言不能相同')
      return
    }
    if (input.length > 500) {
      setError('MyMemory 免费版单次最多 500 字符，请分段翻译')
      return
    }
    setBusy(true)
    setError('')
    try {
      const pair = `${from}|${to}`
      const data = await cached(
        `translate:${pair}:${input}`,
        5 * 60 * 1000,
        () => fetchJson<{ responseData?: { translatedText?: string }; responseStatus?: number; error?: string }>(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(input.trim())}&langpair=${encodeURIComponent(pair)}`,
        ),
      )
      if (data.responseStatus && data.responseStatus >= 400) {
        throw new Error(data.error || '翻译服务返回错误')
      }
      const text = data.responseData?.translatedText
      if (!text) throw new Error('未获得翻译结果')
      setResult(text)
    } catch (err) {
      setError(err instanceof Error ? err.message : '翻译失败')
    } finally {
      setBusy(false)
    }
  }

  const swap = () => {
    setFrom(to)
    setTo(from)
    setResult('')
  }

  return (
    <ToolLayout title="文本翻译" description="多语言文本互译，基于 MyMemory 公共翻译接口。翻译内容会发送给第三方服务，免费版有字符与频率限制；结果在浏览器内缓存 5 分钟">
      <Panel title="翻译设置">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Select value={from} onChange={setFrom} options={LANGS} ariaLabel="源语言" />
          <Button variant="ghost" onClick={swap}>互换</Button>
          <Select value={to} onChange={setTo} options={LANGS} ariaLabel="目标语言" />
          <span className="faint" style={{ fontSize: 12, marginLeft: 'auto' }}>{input.length}/500</span>
        </div>
      </Panel>

      <Panel title="输入文本">
        <TextBox value={input} onChange={setInput} rows={7} placeholder="输入要翻译的文本…" mono={false} />
        <div style={{ marginTop: 10 }}>
          <Button onClick={() => void translate()} disabled={busy || !input.trim()}>
            {busy ? '翻译中…' : '翻译'}
          </Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="翻译结果">
        <ResultBox value={result} rows={7} />
      </Panel>

      <Panel title="关于数据去向">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          点击翻译时，你输入的文本会发送给 MyMemory（mymemory.translated.net）公共翻译服务。请勿翻译包含敏感信息的文本。免费版约 500 字符/次、每日有额度限制。
        </p>
      </Panel>
    </ToolLayout>
  )
}
