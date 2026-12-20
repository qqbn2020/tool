import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,./:;<=>?@[]^_`{|}~"'
const INDEX = new Map<string, number>([...ALPHABET].map((char, index) => [char, index]))

const encodeBase91 = (bytes: Uint8Array): string => {
  let out = ''
  let queue = 0
  let bits = 0
  for (const byte of bytes) {
    queue |= byte << bits
    bits += 8
    if (bits > 13) {
      let value = queue & 8191
      if (value > 88) {
        queue >>= 13
        bits -= 13
      } else {
        value = queue & 16383
        queue >>= 14
        bits -= 14
      }
      out += ALPHABET[value % 91] + ALPHABET[Math.floor(value / 91)]
    }
  }
  if (bits) {
    out += ALPHABET[queue % 91]
    if (bits > 7 || queue > 90) out += ALPHABET[Math.floor(queue / 91)]
  }
  return out
}

const decodeBase91 = (text: string): Uint8Array => {
  const out: number[] = []
  let queue = 0
  let bits = 0
  let value = -1
  for (const char of text) {
    const digit = INDEX.get(char)
    if (digit === undefined) continue
    if (value < 0) {
      value = digit
      continue
    }
    value += digit * 91
    queue |= value << bits
    bits += (value & 8191) > 88 ? 13 : 14
    do {
      out.push(queue & 0xff)
      queue >>= 8
      bits -= 8
    } while (bits > 7)
    value = -1
  }
  if (value >= 0) out.push((queue | (value << bits)) & 0xff)
  return new Uint8Array(out)
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export default function Base91Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [raw, setRaw] = useState('ToolHub 工具箱 2026')
  const toast = useToast()

  const out = useMemo(() => {
    try {
      if (mode === 'encode') {
        const bytes = encoder.encode(raw)
        const value = encodeBase91(bytes)
        return {
          error: '',
          value,
          stats: `UTF-8 ${bytes.length} 字节 → Base91 ${value.length} 字符（开销 ${((value.length / Math.max(1, bytes.length) - 1) * 100).toFixed(1)}%，Base64 同长度约 ${Math.ceil(bytes.length / 3) * 4} 字符）`,
        }
      }
      const bytes = decodeBase91(raw)
      return { error: '', value: decoder.decode(bytes), stats: `Base91 ${raw.trim().length} 字符 → ${bytes.length} 字节` }
    } catch {
      return { error: '解码失败：输入含有非 Base91 字符或字节序列不是合法 UTF-8', value: '', stats: '' }
    }
  }, [mode, raw])

  return (
    <ToolLayout title="Base91 编解码" description="同样内容，Base91 比 Base64 省两成多字符；不可打印字节也能塞进纯文本通道">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'encode' | 'decode')}
            options={[
              { value: 'encode', label: '文本 → Base91' },
              { value: 'decode', label: 'Base91 → 文本' },
            ]}
          />
        }
      >
        <Field label={mode === 'encode' ? '原文' : 'Base91 串'} hint={mode === 'encode' ? '按 UTF-8 转字节再编码' : '非法字符会被忽略'}>
          <TextBox value={raw} onChange={setRaw} rows={5} placeholder={mode === 'encode' ? 'hello' : 'G8%pN'} />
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
            <ResultBox value={out.value} rows={5} />
            <p className="mono faint" style={{ marginTop: 10 }}>{out.stats}</p>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              basE91 用 91 个可打印字符，每 13 或 14 位二进制转成 1 或 2 个字符，所以体积接近 log(256)/log(91) ≈ 1.23 倍（Base64 是 1.33 倍）。
              字母表里包含双引号与反斜杠之外的常见标点，直接放进 JSON 字符串前记得做转义。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
