import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'

const encode = (bytes: Uint8Array): string => {
  let output = ''
  for (let index = 0; index < bytes.length; index += 2) {
    if (index + 1 < bytes.length) {
      const value = bytes[index] * 256 + bytes[index + 1]
      output += ALPHABET[value % 45] + ALPHABET[Math.floor(value / 45) % 45] + ALPHABET[Math.floor(value / 2025)]
    } else {
      const value = bytes[index]
      output += ALPHABET[value % 45] + ALPHABET[Math.floor(value / 45)]
    }
  }
  return output
}

const decode = (text: string): Uint8Array => {
  const clean = text.replace(/\s+/g, '').toUpperCase()
  const bytes: number[] = []
  for (let index = 0; index < clean.length; index += 3) {
    const chunk = clean.slice(index, index + 3)
    if (chunk.length < 2) throw new Error('长度不对：末尾残留单个字符')
    const digits = [...chunk].map((char) => {
      const value = ALPHABET.indexOf(char)
      if (value < 0) throw new Error(`非法字符「${char}」，Base45 只允许 ${ALPHABET}`)
      return value
    })
    const value = digits[0] + digits[1] * 45 + (digits[2] ?? 0) * 2025
    if (digits.length === 3) {
      if (value > 0xffff) throw new Error('数值越界，编码串可能被截断或损坏')
      bytes.push(Math.floor(value / 256), value % 256)
    } else {
      if (value > 0xff) throw new Error('数值越界，编码串可能被损坏')
      bytes.push(value)
    }
  }
  return new Uint8Array(bytes)
}

export default function Base45Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [raw, setRaw] = useState('Hello!!')
  const [encoded, setEncoded] = useState('BB8')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      if (mode === 'encode') {
        const bytes = new TextEncoder().encode(raw)
        const text = encode(bytes)
        return { text, bytes: bytes.length, error: '', hex: [...bytes].map((value) => value.toString(16).padStart(2, '0')).join(' ') }
      }
      const bytes = decode(encoded)
      const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
      return { text, bytes: bytes.length, error: '', hex: [...bytes].map((value) => value.toString(16).padStart(2, '0')).join(' ') }
    } catch (err) {
      return { text: '', bytes: 0, error: err instanceof Error ? err.message : '转换失败', hex: '' }
    }
  }, [mode, raw, encoded])

  return (
    <ToolLayout title="Base45 编解码" description="字母表只有 45 个字符，可以塞进二维码的 alphanumeric 模式，比 Base64 更省空间">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '文本 → Base45' },
              { value: 'decode', label: 'Base45 → 文本' },
            ]}
          />
        }
      >
        {mode === 'encode' ? (
          <Field label="文本" hint="按 UTF-8 转字节再编码">
            <TextBox value={raw} onChange={setRaw} rows={3} placeholder="Hello!!" />
          </Field>
        ) : (
          <Field label="Base45 字符串" hint="空白会被忽略">
            <TextBox value={encoded} onChange={setEncoded} rows={3} placeholder="%69 VD92EX0" />
          </Field>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button variant="ghost" onClick={() => copyText(out.text).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        }
      >
        {out.error ? (
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        ) : (
          <div className="mono" style={{ fontSize: 13.5, wordBreak: 'break-all', lineHeight: 1.9 }}>{out.text || '（空）'}</div>
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          字节数 {out.bytes}　十六进制 {out.hex || '—'}
        </p>
      </Panel>

      <Panel title="它为什么存在">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          QR 码的 alphanumeric 模式只支持 45 个字符（0-9、大写字母和几个符号），Base64 的 <code className="mono">a-z</code> 用不了，
          只能走低效的 byte 模式。Base45 的字符表正好落在这个集合里，同样的内容二维码能小三成——欧盟数字新冠证书就用了它。
        </p>
      </Panel>
    </ToolLayout>
  )
}
