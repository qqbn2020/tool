import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = '这是一个纯前端的朗读工具，用的是浏览器自带的语音合成。声音来自你系统已安装的语音包，所以不需要联网，句子也不会被上传。'

export default function TtsTool() {
  const [text, setText] = useState(SAMPLE)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceName, setVoiceName] = useState('')
  const [rate, setRate] = useState('1')
  const [pitch, setPitch] = useState('1')
  const [volume, setVolume] = useState('1')
  const [mode, setMode] = useState<'plain' | 'chunk'>('plain')
  const [chunkSize, setChunkSize] = useState('80')
  const [index, setIndex] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const toast = useToast()

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    if (!supported) return
    const load = () => {
      const list = window.speechSynthesis.getVoices()
      if (list.length) setVoices(list)
    }
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load)
      window.speechSynthesis.cancel()
    }
  }, [supported])

  const chunks = useMemo(() => {
    const source = text.trim()
    if (!source) return []
    if (mode === 'plain') return [source]
    const size = Math.max(20, Number(chunkSize) || 80)
    const pieces: string[] = []
    let buffer = ''
    for (const sentence of source.split(/(?<=[。！？!?；;\n])/)) {
      if ((buffer + sentence).length > size && buffer) {
        pieces.push(buffer.trim())
        buffer = sentence
      } else buffer += sentence
    }
    if (buffer.trim()) pieces.push(buffer.trim())
    return pieces
  }, [text, mode, chunkSize])

  const zhVoices = voices.filter((voice) => /zh|Chinese/i.test(voice.lang) || /中文|普通话|Chinese/i.test(voice.name))

  const speak = () => {
    if (!supported) {
      toast('当前浏览器不支持语音合成', 'error')
      return
    }
    window.speechSynthesis.cancel()
    if (!chunks.length) {
      toast('先输入要朗读的文本', 'error')
      return
    }
    const queue = chunks
    setSpeaking(true)
    queue.forEach((piece, i) => {
      const utterance = new SpeechSynthesisUtterance(piece)
      const voice = voices.find((item) => item.name === voiceName)
      if (voice) utterance.voice = voice
      utterance.lang = voice?.lang ?? (/[一-龥]/.test(piece) ? 'zh-CN' : 'en-US')
      utterance.rate = Math.max(0.1, Number(rate) || 1)
      utterance.pitch = Math.max(0, Number(pitch) || 1)
      utterance.volume = Math.max(0, Math.min(1, Number(volume) || 1))
      utterance.onstart = () => setIndex(i)
      if (i === queue.length - 1) {
        utterance.onend = () => {
          setSpeaking(false)
          setIndex(0)
        }
      }
      utterance.onerror = () => {
        setSpeaking(false)
        setIndex(0)
      }
      window.speechSynthesis.speak(utterance)
    })
  }

  const stop = () => {
    if (supported) window.speechSynthesis.cancel()
    setSpeaking(false)
    setIndex(0)
  }

  return (
    <ToolLayout title="文本朗读 TTS" description="校对文章、听长文、练发音，用系统语音直接读，不上传不联网">
      <Panel title="文本">
        <TextBox value={text} onChange={setText} rows={7} placeholder="粘贴要朗读的内容" />
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="音色" inline hint={`共 ${voices.length} 个可用语音`}>
            <Select
              value={voiceName}
              onChange={setVoiceName}
              ariaLabel="音色"
              style={{ minWidth: 260 }}
              options={[{ value: '', label: '默认（按文本自动选）' }, ...voices.map((voice) => ({ value: voice.name, label: `${voice.name} · ${voice.lang}` }))]}
            />
          </Field>
          {zhVoices.length > 0 && (
            <Field label="中文音色" inline>
              <Select
                value={zhVoices.some((voice) => voice.name === voiceName) ? voiceName : ''}
                onChange={setVoiceName}
                ariaLabel="中文音色"
                style={{ minWidth: 220 }}
                options={[{ value: '', label: '不指定' }, ...zhVoices.map((voice) => ({ value: voice.name, label: `${voice.name}` }))]}
              />
            </Field>
          )}
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="语速" inline hint="0.5 – 2">
            <Input value={rate} onChange={setRate} type="number" step={0.1} min={0.5} max={2} ariaLabel="语速" style={{ width: 90 }} />
          </Field>
          <Field label="音调" inline hint="0 – 2">
            <Input value={pitch} onChange={setPitch} type="number" step={0.1} min={0} max={2} ariaLabel="音调" style={{ width: 90 }} />
          </Field>
          <Field label="音量" inline hint="0 – 1">
            <Input value={volume} onChange={setVolume} type="number" step={0.1} min={0} max={1} ariaLabel="音量" style={{ width: 90 }} />
          </Field>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'plain' | 'chunk')}
            options={[
              { value: 'plain', label: '整段读' },
              { value: 'chunk', label: '分句读' },
            ]}
          />
          {mode === 'chunk' && (
            <Field label="每段字数" inline>
              <Input value={chunkSize} onChange={setChunkSize} type="number" min={20} max={400} step={10} ariaLabel="每段字数" style={{ width: 90 }} />
            </Field>
          )}
        </div>
        <div className="row" style={{ marginTop: 12, gap: 10 }}>
          <Button onClick={speak} disabled={!supported}>{speaking ? '重新朗读' : '开始朗读'}</Button>
          <Button variant="ghost" onClick={stop} disabled={!speaking}>停止</Button>
        </div>
        {!supported && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>当前浏览器不支持 SpeechSynthesis，建议用 Edge 或 Chrome。</p>}
      </Panel>

      <Panel title="分句预览">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>#</th>
              <th style={{ width: 70 }}>字数</th>
              <th>内容</th>
            </tr>
          </thead>
          <tbody>
            {chunks.slice(0, 20).map((piece, i) => (
              <tr key={i} style={{ background: i === index && speaking ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : undefined }}>
                <td className="mono">{i + 1}</td>
                <td className="mono">{piece.length}</td>
                <td style={{ fontSize: 13 }}>{piece}</td>
              </tr>
            ))}
            {chunks.length === 0 && (
              <tr>
                <td colSpan={3} className="faint">暂无内容</td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10 }}>共 {chunks.length} 段 · 预计 {Math.max(1, Math.round((text.length / 4.2) / Math.max(0.5, Number(rate) || 1)))} 秒读完</p>
      </Panel>

      <Panel title="说明">
        <ResultBox
          rows={5}
          value={`· 声音来自操作系统语音包（Windows 中文通常为「Microsoft 晓晓 / 慧慧 / 云希」）
· 分句读可以绕开部分浏览器「长文本中途截断」的老 bug
· 语速 1 为正常，1.5 约 1.5 倍；音调越高越尖，越低越沉
· 只在本机合成，文本不会上传；离线状态也能用`}
        />
      </Panel>
    </ToolLayout>
  )
}
