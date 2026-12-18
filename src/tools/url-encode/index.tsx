import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

export default function UrlEncodeTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const toast = useToast()

  const output = (() => {
    if (!input) return ''
    try {
      return mode === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input)
    } catch {
      return '解码失败：输入包含不合法的转义序列'
    }
  })()

  return (
    <ToolLayout title="URL 编码 / 解码" description="encodeURIComponent / decodeURIComponent 互转">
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
          onChange={setInput}
          placeholder={mode === 'encode' ? '输入要编码的内容…' : '输入 %E4%B8%AD%E6%96%87…'}
        />
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={async () => {
              if (await copyText(output)) toast('已复制', 'success')
              else toast('复制失败', 'error')
            }}
            disabled={!output}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} />
      </Panel>
    </ToolLayout>
  )
}
