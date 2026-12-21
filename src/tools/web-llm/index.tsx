import { useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const MODELS = [
  { value: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', label: 'Qwen2.5 0.5B（约 300 MB，最快）' },
  { value: 'Llama-3.2-1B-Instruct-q4f32_1-MLC', label: 'Llama 3.2 1B（约 700 MB）' },
]

export default function WebLlmTool() {
  const [model, setModel] = useState(MODELS[0].value)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [status, setStatus] = useState('')
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const engineRef = useRef<any>(null)
  const loadedModelRef = useRef<string>('')
  const toast = useToast()

  const loadEngine = async () => {
    if (engineRef.current && loadedModelRef.current === model) return engineRef.current
    const { CreateMLCEngine } = await import('@mlc-ai/web-llm')
    engineRef.current = await CreateMLCEngine(model, {
      initProgressCallback: (report) => {
        setStatus(report.text || '加载模型中…')
        setProgress(Math.round((report.progress || 0) * 100))
      },
    })
    loadedModelRef.current = model
    return engineRef.current
  }

  const send = async () => {
    const text = input.trim()
    if (!text) {
      setError('请输入问题')
      return
    }
    if (model !== loadedModelRef.current) {
      engineRef.current = null
    }
    setBusy(true)
    setError('')
    setInput('')
    const history: Message[] = [...messages, { role: 'user', content: text }]
    setMessages([...history, { role: 'assistant', content: '' }])
    try {
      setStatus('准备模型…')
      setProgress(0)
      const engine = await loadEngine()
      setStatus('')
      const stream = await engine.chat.completions.create({
        messages: history.map((m) => ({ role: m.role, content: m.content })),
        stream: true,
        temperature: 0.7,
        max_tokens: 512,
      })
      let answer = ''
      for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta?.content ?? ''
        answer += delta
        setMessages([...history, { role: 'assistant', content: answer }])
      }
      if (!answer) throw new Error('模型没有返回内容')
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请检查网络或换个模型重试')
      setMessages(history)
    } finally {
      setBusy(false)
      setStatus('')
    }
  }

  const clear = () => {
    setMessages([])
    setError('')
    setInput('')
    engineRef.current = null
    loadedModelRef.current = ''
    toast('对话已清空', 'success')
  }

  return (
    <ToolLayout title="本地大模型对话" description="在浏览器内运行小型开源大模型进行对话。首次需联网下载模型（数百 MB），之后由浏览器缓存；对话内容在本地处理，不会上传服务器">
      <Panel title="模型设置">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Select value={model} onChange={(v) => { setModel(v); clear() }} options={MODELS} ariaLabel="模型" grow />
          <Button variant="ghost" onClick={clear} disabled={busy}>清空对话</Button>
        </div>
        {busy && status && (
          <div style={{ marginTop: 12 }}>
            <div className="faint" style={{ fontSize: 13, marginBottom: 6 }}>{status} · {progress}%</div>
            <div style={{ height: 6, borderRadius: 3, background: 'var(--surface-2)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progress}%`, background: 'var(--accent)', transition: 'width 0.2s' }} />
            </div>
            <p className="faint" style={{ fontSize: 12, marginTop: 6 }}>首次加载较大，请保持页面打开并耐心等待；切换模型会重新下载。</p>
          </div>
        )}
      </Panel>

      <Panel title="对话">
        {messages.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%', padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: m.role === 'user' ? 'var(--accent)' : 'var(--surface-2)',
                  color: m.role === 'user' ? '#fff' : 'var(--text)',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.7,
                }}
              >
                <div className="faint" style={{ fontSize: 11, marginBottom: 4, opacity: 0.8 }}>
                  {m.role === 'user' ? '你' : '模型'}
                </div>
                {m.content || (busy && i === messages.length - 1 ? '生成中…' : '')}
              </div>
            ))}
          </div>
        )}
        <TextBox value={input} onChange={setInput} rows={4} placeholder="输入你的问题，Enter 发送…" mono={false} />
        <div style={{ marginTop: 10 }}>
          <Button onClick={() => void send()} disabled={busy || !input.trim()}>
            {busy ? '生成中…' : '发送'}
          </Button>
        </div>
        {error && <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title="关于模型与隐私">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          基于开源项目{' '}
          <a href="https://github.com/mlc-ai/web-llm" target="_blank" rel="noreferrer">MLC LLM</a>
          {' '}在浏览器内运行。模型与 WebGPU/WASM 运行库首次需联网下载并缓存，之后可离线使用；对话全程在本地，不会上传服务器。小模型能力有限，复杂推理可能产生错误，请自行判断输出准确性。需要支持 WebGPU 的现代浏览器，不支持时会自动降级到 WASM（较慢）。
        </p>
      </Panel>
    </ToolLayout>
  )
}
