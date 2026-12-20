import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

function encodeQP(text: string, lineLength: number) {
  const bytes = new TextEncoder().encode(text)
  const out: string[] = []
  let line = ''
  const pushLine = () => {
    out.push(line + '=')
    line = ''
  }
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i]
    const isLast = i === bytes.length - 1
    let token: string
    if (byte === 0x0a) {
      out.push(line)
      line = ''
      continue
    }
    if (byte === 0x0d) continue
    const printable = (byte >= 33 && byte <= 126 && byte !== 0x3d) || ((byte === 32 || byte === 9) && !isLast)
    token = printable ? String.fromCharCode(byte) : '=' + byte.toString(16).toUpperCase().padStart(2, '0')
    if (line.length + token.length > lineLength - 1) pushLine()
    line += token
  }
  if (line) out.push(line)
  return out.join('\n')
}

function decodeQP(text: string) {
  const joined = text.replace(/=\r?\n/g, '')
  const bytes: number[] = []
  for (let i = 0; i < joined.length; i++) {
    const char = joined[i]
    if (char === '=') {
      const pair = joined.slice(i + 1, i + 3)
      if (/^[0-9A-Fa-f]{2}$/.test(pair)) {
        bytes.push(parseInt(pair, 16))
        i += 2
        continue
      }
      bytes.push(0x3d)
      continue
    }
    const code = char.charCodeAt(0)
    if (code < 128) bytes.push(code)
    else {
      const encoded = new TextEncoder().encode(char)
      bytes.push(...encoded)
    }
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes))
}

export default function QuotedPrintableTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [input, setInput] = useState('这是一封测试邮件，包含中文与 = 号。\n第二行内容。')
  const [lineLength, setLineLength] = useState('76')

  const output = useMemo(() => {
    if (mode === 'encode') {
      const length = Math.max(20, Math.min(200, Number(lineLength) || 76))
      return encodeQP(input, length)
    }
    return decodeQP(input)
  }, [mode, input, lineLength])

  const stats = useMemo(() => {
    const encoded = mode === 'encode' ? output : input
    const escapes = (encoded.match(/=[0-9A-F]{2}/g) ?? []).length
    const soft = (encoded.match(/=\r?\n/g) ?? []).length
    return { escapes, soft, lines: encoded.split('\n').length }
  }, [mode, input, output])

  return (
    <ToolLayout
      title="Quoted-Printable 编解码"
      description="邮件正文里的 =E4=B8=AD 就是 QP 编码，这里能双向转换并解释软换行"
    >
      <Panel title="方向">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'encode', label: '文本 → QP' },
            { value: 'decode', label: 'QP → 文本' },
          ]}
        />
      </Panel>

      <Panel title="内容">
        <Field label={mode === 'encode' ? '原始文本' : 'QP 编码内容'}>
          <TextBox value={input} onChange={setInput} rows={8} />
        </Field>
        {mode === 'encode' && (
          <Field label="每行最大长度" hint="RFC 2045 规定不超过 76">
            <Input value={lineLength} onChange={setLineLength} type="number" min={20} max={200} step={4} />
          </Field>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <span className="chip">
            {stats.lines} 行 · {stats.escapes} 个转义 · {stats.soft} 处软换行
          </span>
        }
      >
        <ResultBox value={output} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>QP 把非 ASCII 与不可打印字节写成 `=XX` 十六进制，中文在 UTF-8 下通常是三组 =XX。</li>
          <li>行尾的 `=` 是软换行，表示下一行是接续内容，解码时要先去掉它再解析。</li>
          <li>空格与制表符出现在行尾时必须转义，否则传输过程中容易被裁掉。</li>
          <li>邮件头里的 `=?UTF-8?B?xxx?=` 是另一种编码（RFC 2047），B 表示 Base64、Q 表示 QP 变体。</li>
          <li>现在多数邮件客户端已默认 UTF-8 传输，QP 主要出现在老系统与部分通知邮件里。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
