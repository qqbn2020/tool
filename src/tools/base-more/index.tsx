import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './base-more.module.css'

type Kind = 'base32' | 'base58' | 'base85'
type Mode = 'encode' | 'decode'

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

const SAMPLES: Record<Kind, string> = {
  base32: 'ToolHub 工具箱',
  base58: 'Hello Base58',
  base85: 'Ascii85 编码示例',
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toBase32(bytes: Uint8Array, padding: boolean): string {
  let bits = 0
  let value = 0
  let output = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      output += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) output += B32[(value << (5 - bits)) & 31]
  if (padding) while (output.length % 8 !== 0) output += '='
  return output
}

function fromBase32(input: string): Uint8Array {
  const clean = input.replace(/[\s=-]/g, '').toUpperCase()
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const char of clean) {
    const index = B32.indexOf(char)
    if (index < 0) throw new Error(`Base32 含非法字符「${char}」`)
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return new Uint8Array(out)
}

function toBase58(bytes: Uint8Array): string {
  let value = 0n
  for (const byte of bytes) value = (value << 8n) | BigInt(byte)
  let output = ''
  while (value > 0n) {
    const rest = Number(value % 58n)
    output = B58[rest] + output
    value /= 58n
  }
  for (const byte of bytes) {
    if (byte === 0) output = '1' + output
    else break
  }
  return output || '1'
}

function fromBase58(input: string): Uint8Array {
  const clean = input.replace(/\s/g, '')
  let value = 0n
  for (const char of clean) {
    const index = B58.indexOf(char)
    if (index < 0) throw new Error(`Base58 含非法字符「${char}」`)
    value = value * 58n + BigInt(index)
  }
  const bytes: number[] = []
  while (value > 0n) {
    bytes.unshift(Number(value & 0xffn))
    value >>= 8n
  }
  let leadingZeros = 0
  for (const char of clean) {
    if (char === '1') leadingZeros++
    else break
  }
  return new Uint8Array([...new Array(leadingZeros).fill(0), ...bytes])
}

function toBase85(bytes: Uint8Array): string {
  let output = ''
  for (let index = 0; index < bytes.length; index += 4) {
    const chunk = bytes.subarray(index, index + 4)
    const size = chunk.length
    const padded = new Uint8Array(4)
    padded.set(chunk)
    let value = ((padded[0] << 24) | (padded[1] << 16) | (padded[2] << 8) | padded[3]) >>> 0
    if (size === 4 && value === 0) {
      output += 'z'
      continue
    }
    const chars: string[] = []
    for (let i = 0; i < 5; i++) {
      chars.unshift(String.fromCharCode((value % 85) + 33))
      value = Math.floor(value / 85)
    }
    output += size === 4 ? chars.join('') : chars.slice(0, size + 1).join('')
  }
  return output
}

function fromBase85(input: string): Uint8Array {
  const text = input.replace(/<~|~>/g, '').replace(/\s/g, '')
  const out: number[] = []
  let group: number[] = []
  const flush = (complete: boolean) => {
    const size = group.length
    const value = group.reduce((acc, digit) => acc * 85 + (digit - 33), 0)
    const bytes = [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff]
    const keep = complete ? 4 : size - 1
    out.push(...bytes.slice(0, Math.max(0, keep)))
    group = []
  }
  for (const char of text) {
    if (char === 'z') {
      out.push(0, 0, 0, 0)
      continue
    }
    group.push(char.charCodeAt(0))
    if (group.length === 5) flush(true)
  }
  if (group.length > 1) flush(false)
  return new Uint8Array(out)
}

function convert(kind: Kind, mode: Mode, input: string, padding: boolean): string {
  if (mode === 'encode') {
    const bytes = encoder.encode(input)
    if (kind === 'base32') return toBase32(bytes, padding)
    if (kind === 'base58') return toBase58(bytes)
    return toBase85(bytes)
  }
  if (kind === 'base32') return decoder.decode(fromBase32(input))
  if (kind === 'base58') return decoder.decode(fromBase58(input))
  return decoder.decode(fromBase85(input))
}

export default function BaseMoreTool() {
  const [kind, setKind] = useState<Kind>('base32')
  const [mode, setMode] = useState<Mode>('encode')
  const [padding, setPadding] = useState(true)
  const [input, setInput] = useState(SAMPLES.base32)
  const toast = useToast()

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' }
    try {
      return { output: convert(kind, mode, input, padding), error: '' }
    } catch (exception) {
      return { output: '', error: exception instanceof Error ? exception.message : '解码失败' }
    }
  }, [kind, mode, input, padding])

  return (
    <ToolLayout
      title="Base32 / Base58 / Base85"
      description="Base64 之外的几种编码：TOTP 密钥用 Base32，比特币地址用 Base58，PDF 内部流常用 Ascii85"
    >
      <Panel
        title={mode === 'encode' ? '原文' : '编码串'}
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLES[kind])}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setInput('')}>
              清空
            </Button>
          </div>
        }
      >
        <div className={styles.options}>
          <Segmented
            value={kind}
            onChange={(value) => {
              setKind(value)
              setInput(SAMPLES[value])
            }}
            options={[
              { value: 'base32', label: 'Base32' },
              { value: 'base58', label: 'Base58' },
              { value: 'base85', label: 'Base85 / Ascii85' },
            ]}
          />
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '编码' },
              { value: 'decode', label: '解码' },
            ]}
          />
          {kind === 'base32' && (
            <label className={styles.checkbox}>
              <input type="checkbox" checked={padding} onChange={(event) => setPadding(event.target.checked)} />
              保留 = 填充
            </label>
          )}
        </div>
        <TextBox value={input} onChange={setInput} rows={6} placeholder="输入待处理内容…" />
        <p className={styles.note}>
          {kind === 'base32' && 'RFC 4648 标准字母表（A-Z2-7），TOTP / 谷歌验证器密钥常见这种形式。'}
          {kind === 'base58' && '比特币字母表，去掉了 0、O、I、l 等易混淆字符；解码时会还原前导 1（零字节）。'}
          {kind === 'base85' && 'Adobe Ascii85：每 4 字节编成 5 个字符，连续的 0 压缩为 z，可自动忽略 <~ ~> 包裹。'}
        </p>
      </Panel>

      <Panel
        title={mode === 'encode' ? '编码结果' : '解码结果'}
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? <div className={styles.error}>{error}</div> : <ResultBox value={output} rows={6} />}
      </Panel>
    </ToolLayout>
  )
}
