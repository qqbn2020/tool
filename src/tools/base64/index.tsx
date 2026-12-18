import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

function encodeUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((b) => (binary += String.fromCharCode(b)))
  return btoa(binary)
}

function decodeUtf8(base64: string): string {
  const binary = atob(base64.replace(/\s/g, ''))
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export default function Base64Tool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const toast = useToast()

  const run = () => {
    try {
      setOutput(mode === 'encode' ? encodeUtf8(input) : decodeUtf8(input))
    } catch {
      setOutput('')
      toast('输入内容不合法，请检查', 'error')
    }
  }

  const swap = () => {
    setInput(output)
    setOutput('')
    setMode(mode === 'encode' ? 'decode' : 'encode')
  }

  return (
    <ToolLayout title="Base64 编码 / 解码" description="文本与 Base64 互转，支持中文等 UTF-8 字符">
      <Panel
        title="模式"
        action={
          <div className="row">
            <Button variant={mode === 'encode' ? 'primary' : 'ghost'} onClick={() => setMode('encode')}>
              编码
            </Button>
            <Button variant={mode === 'decode' ? 'primary' : 'ghost'} onClick={() => setMode('decode')}>
              解码
            </Button>
          </div>
        }
      >
        <TextBox
          value={input}
          onChange={(v) => {
            setInput(v)
            setOutput('')
          }}
          placeholder={mode === 'encode' ? '输入要编码的文本…' : '输入要解码的 Base64…'}
        />
      </Panel>

      <Panel
        title="结果"
        action={
          <div className="row">
            <Button variant="ghost" onClick={swap} disabled={!output}>
              交换
            </Button>
            <Button variant="ghost" onClick={run} disabled={!input}>
              {mode === 'encode' ? '编码' : '解码'}
            </Button>
            <Button
              onClick={async () => {
                if (await copyText(output)) toast('已复制到剪贴板', 'success')
                else toast('复制失败', 'error')
              }}
              disabled={!output}
            >
              复制
            </Button>
          </div>
        }
      >
        <ResultBox value={output} />
      </Panel>
    </ToolLayout>
  )
}
