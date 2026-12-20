import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Segmented, Field, TextBox, Button, ResultBox, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const encode = (bytes: Uint8Array, name: string): string => {
  const lines: string[] = [`begin 644 ${name || 'file.txt'}`]
  for (let offset = 0; offset < bytes.length; offset += 45) {
    const chunk = bytes.subarray(offset, offset + 45)
    let line = String.fromCharCode(chunk.length + 32)
    for (let i = 0; i < chunk.length; i += 3) {
      const b0 = chunk[i]
      const b1 = chunk[i + 1] ?? 0
      const b2 = chunk[i + 2] ?? 0
      const values = [b0 >> 2, ((b0 & 3) << 4) | (b1 >> 4), ((b1 & 15) << 2) | (b2 >> 6), b2 & 63]
      for (const value of values) line += String.fromCharCode(value === 0 ? 0x60 : value + 32)
    }
    lines.push(line)
  }
  lines.push('`')
  lines.push('end')
  return lines.join('\n')
}

const decode = (text: string): { ok: true; data: Uint8Array; name: string } | { ok: false; error: string } => {
  const lines = text.split(/\r?\n/)
  const begin = lines.find(line => /^begin\s+\d+\s+/.test(line))
  if (!begin) return { ok: false, error: '找不到 begin 行，可能不是 uuencode 文本' }
  const name = begin.split(/\s+/)[2] ?? 'file.bin'
  const out: number[] = []
  let started = false
  for (const line of lines) {
    if (line === begin) {
      started = true
      continue
    }
    if (!started) continue
    if (line.startsWith('end')) break
    if (!line) continue
    const length = line.charCodeAt(0) - 32
    if (length <= 0) break
    const values: number[] = []
    for (let i = 1; i < line.length; i++) {
      const code = line.charCodeAt(i)
      const value = code === 0x60 ? 0 : code - 32
      values.push(value & 63)
    }
    const bytes: number[] = []
    for (let i = 0; i + 3 < values.length; i += 4) {
      const [a, b, c, d] = [values[i], values[i + 1], values[i + 2], values[i + 3]]
      bytes.push((a << 2) | (b >> 4), ((b & 15) << 4) | (c >> 2), ((c & 3) << 6) | d)
    }
    out.push(...bytes.slice(0, Math.min(length, bytes.length)))
  }
  return { ok: true, data: new Uint8Array(out), name }
}

export default function UuencodeTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [text, setText] = useState('hello uuencode\n中文也可以\n')
  const [fileName, setFileName] = useState('file.txt')
  const toast = useToast()

  const output = useMemo(() => {
    if (mode === 'encode') return encode(encoder.encode(text), fileName)
    const result = decode(text)
    if (!result.ok) return result.error
    const printable = [...result.data].every(byte => byte === 9 || byte === 10 || (byte >= 32 && byte < 127) || byte >= 128)
    return printable
      ? `${decoder.decode(result.data)}\n\n/* 文件名：${result.name}，${result.data.length} 字节 */`
      : `/* 二进制内容，非文本无法直接展示 */\n${[...result.data.slice(0, 64)].map(byte => byte.toString(16).padStart(2, '0')).join(' ')}${result.data.length > 64 ? ' …' : ''}\n/* 文件名：${result.name}，${result.data.length} 字节 */`
  }, [mode, text, fileName])

  return (
    <ToolLayout
      title="UUencode 编解码"
      description="uuencode 是邮件时代把二进制塞进纯文本的老办法：每行 45 字节，每 3 字节拆成 4 个可打印字符。这里支持编码与解码往返。"
    >
      <Panel title="模式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'encode' | 'decode')}
          options={[
            { value: 'encode', label: '编码' },
            { value: 'decode', label: '解码' },
          ]}
        />
        {mode === 'encode' && (
          <div style={{ marginTop: 12 }}>
            <Field label="文件名" hint="写在 begin 行里，解码时还原">
              <Input value={fileName} onChange={setFileName} placeholder="file.txt" />
            </Field>
          </div>
        )}
      </Panel>

      <Panel title={mode === 'encode' ? '原文' : 'uuencode 文本'}>
        <TextBox value={text} onChange={setText} rows={10} />
      </Panel>

      <Panel
        title={mode === 'encode' ? '编码结果' : '解码结果'}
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
        <ResultBox value={output} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>每行首字符表示该行字节数（字节数 + 32），所以长度为 0 时首字符是反引号，等价于结束标志。</li>
          <li>编码时值为 0 的 6 位组写成反引号而不是空格，避免行尾空格被邮件系统吞掉。</li>
          <li>行首的 `begin 644` 中 644 是 Unix 权限，解码后写入文件时会按它设置。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
