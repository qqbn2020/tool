import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function Base64WrapTool() {
  const [text, setText] = useState('SGVsbG8sIFRvb2xIdWIhIFRoaXMgaXMgYSBiYXNlNjQgc3RyaW5nIGZvciB3cmFwcGluZyB0ZXN0Lg==')
  const [mode, setMode] = useState<'wrap' | 'unwrap'>('wrap')
  const [width, setWidth] = useState(64)
  const [keepHeaders, setKeepHeaders] = useState<'on' | 'off'>('on')
  const toast = useToast()

  const output = useMemo(() => {
    const lines = text.split('\n')
    if (mode === 'wrap') {
      const body = text.replace(/\s+/g, '')
      if (!body) return ''
      const chunks: string[] = []
      for (let i = 0; i < body.length; i += width) chunks.push(body.slice(i, i + width))
      return chunks.join('\n')
    }
    // 去掉 PEM 头尾与空行后拼回单行
    const filtered = lines.filter(line => !/^-----/.test(line.trim()) && line.trim() !== '')
    const joined = filtered.join('')
    if (keepHeaders === 'on') {
      const header = lines.find(line => /^-----BEGIN/.test(line.trim()))
      const footer = lines.find(line => /^-----END/.test(line.trim()))
      if (header && footer) return `${header.trim()}\n${joined}\n${footer.trim()}`
    }
    return joined
  }, [text, mode, width, keepHeaders])

  const stats = useMemo(() => {
    const compact = text.replace(/\s+/g, '')
    const lines = text.split('\n').length
    return {
      chars: compact.length,
      lines,
      bytes: Math.floor((compact.replace(/=+$/, '').length * 3) / 4),
      longest: Math.max(0, ...text.split('\n').map(line => line.length)),
    }
  }, [text])

  return (
    <ToolLayout
      title="Base64 折行处理"
      description="Base64 按 64 / 76 字符折行（邮件、PEM 证书、部分系统的字段长度限制），或把折行的内容拼回单行方便放进 JSON。"
    >
      <Panel title="内容">
        <TextBox value={text} onChange={setText} rows={9} />
        <div className="faint" style={{ marginTop: 8 }}>
          {stats.chars} 个字符，{stats.lines} 行，最长一行 {stats.longest} 字符，约 {stats.bytes} 字节原始数据
        </div>
      </Panel>

      <Panel title="选项">
        <div className="grid2">
          <Field label="操作">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'wrap' | 'unwrap')}
              options={[
                { value: 'wrap', label: '折行' },
                { value: 'unwrap', label: '拼回一行' },
              ]}
            />
          </Field>
          <Field label="每行字符数">
            <Segmented
              value={String(width)}
              onChange={value => setWidth(Number(value))}
              options={[
                { value: '64', label: '64' },
                { value: '76', label: '76' },
                { value: '80', label: '80' },
              ]}
            />
          </Field>
          <Field label="保留 PEM 头尾">
            <Segmented
              value={keepHeaders}
              onChange={value => setKeepHeaders(value as 'on' | 'off')}
              options={[
                { value: 'on', label: '保留' },
                { value: 'off', label: '去掉' },
              ]}
            />
          </Field>
        </div>
        <Field label="自定义宽度">
          <Range value={width} onChange={setWidth} min={16} max={120} step={4} ariaLabel="每行宽度" />
        </Field>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>MIME / 邮件标准是每行 76 字符，PEM 证书与私钥也是 64 字符折行。</li>
          <li>JSON 字段里不能有裸换行，拼回单行后再内嵌；JWT 的 base64url 本身不折行。</li>
          <li>折行只影响排版，解码时空白会被忽略；真正要检查的是尾部 `=` 填充是否完整。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}

