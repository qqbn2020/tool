import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

const base64NoPad = (bytes: number[]): string => {
  let out = ''
  for (let index = 0; index < bytes.length; index += 3) {
    const chunk = [bytes[index], bytes[index + 1], bytes[index + 2]]
    const count = chunk.filter((value) => value !== undefined).length
    const bits = ((chunk[0] ?? 0) << 16) | ((chunk[1] ?? 0) << 8) | (chunk[2] ?? 0)
    const chars = [bits >> 18, (bits >> 12) & 63, (bits >> 6) & 63, bits & 63]
    const keep = count === 1 ? 2 : count === 2 ? 3 : 4
    out += chars
      .slice(0, keep)
      .map((value) => ALPHABET[value])
      .join('')
  }
  return out
}

const base64Decode = (text: string): number[] => {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, '')
  const bytes: number[] = []
  let buffer = 0
  let bits = 0
  for (const char of clean) {
    buffer = (buffer << 6) | ALPHABET.indexOf(char)
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 0xff)
    }
  }
  return bytes
}

const encodeUtf7 = (text: string): string => {
  let out = ''
  let pending: number[] = []
  const flush = () => {
    if (!pending.length) return
    const bytes: number[] = []
    for (const unit of pending) {
      bytes.push((unit >> 8) & 0xff, unit & 0xff)
    }
    out += `+${base64NoPad(bytes)}-`
    pending = []
  }
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code >= 0x20 && code <= 0x7e && char !== '+') {
      flush()
      out += char
    } else if (char === '+') {
      flush()
      out += '+-'
    } else {
      pending.push(code)
    }
  }
  flush()
  return out
}

const decodeUtf7 = (text: string): string => {
  let out = ''
  let index = 0
  while (index < text.length) {
    if (text[index] !== '+') {
      out += text[index]
      index += 1
      continue
    }
    if (text[index + 1] === '-') {
      out += '+'
      index += 2
      continue
    }
    let end = index + 1
    while (end < text.length && ALPHABET.includes(text[end])) end += 1
    const bytes = base64Decode(text.slice(index + 1, end))
    for (let pointer = 0; pointer + 1 < bytes.length; pointer += 2) {
      out += String.fromCharCode((bytes[pointer] << 8) | bytes[pointer + 1])
    }
    index = text[end] === '-' ? end + 1 : end
  }
  return out
}

export default function Utf7Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [raw, setRaw] = useState('中文测试')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      return { error: '', value: mode === 'encode' ? encodeUtf7(raw) : decodeUtf7(raw) }
    } catch {
      return { error: '输入不是合法的 UTF-7 序列', value: '' }
    }
  }, [mode, raw])

  return (
    <ToolLayout title="UTF-7 编解码" description="老 IMAP 与部分 RSS 里出现 +ZeVnLIqe- 这种串，就是 UTF-7 的修改版 Base64">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'encode' | 'decode')}
            options={[
              { value: 'encode', label: '文本 → UTF-7' },
              { value: 'decode', label: 'UTF-7 → 文本' },
            ]}
          />
        }
      >
        <Field label={mode === 'encode' ? '普通文本' : 'UTF-7 串'} hint={mode === 'encode' ? '可打印 ASCII 原样保留' : '含 +...- 段'}>
          <TextBox value={raw} onChange={setRaw} rows={4} placeholder={mode === 'encode' ? '中文' : '+ZeVnLIqe-'} />
        </Field>
        <div className="row" style={{ marginTop: 12 }}>
          <Button
            variant="ghost"
            onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={4} />
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              UTF-7 把非 ASCII 字符按 UTF-16BE 编成字节，再用<b>没有填充符</b>的 Base64 表示，前后用 <code className="mono">+</code> 与
              <code className="mono">-</code> 包起来；真正的加号写成 <code className="mono">+-</code>。
              它在 Web 上已被淘汰（XSS 绕过历史问题多），只在 IMAP 文件夹名、部分邮件头和旧 RSS 里还见得到。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
