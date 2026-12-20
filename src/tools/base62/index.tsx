import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

const encode = (value: bigint): string => {
  if (value === 0n) return '0'
  let number = value
  let out = ''
  const base = BigInt(ALPHABET.length)
  while (number > 0n) {
    out = ALPHABET[Number(number % base)] + out
    number /= base
  }
  return out
}

const decode = (text: string): bigint | null => {
  const base = BigInt(ALPHABET.length)
  let value = 0n
  for (const char of text) {
    const index = ALPHABET.indexOf(char)
    if (index < 0) return null
    value = value * base + BigInt(index)
  }
  return value
}

interface Base62Out {
  error: string
  value: string
  back: string
  note: string
}

const EMPTY: Base62Out = { error: '', value: '', back: '', note: '' }

export default function Base62Tool() {
  const [mode, setMode] = useState<'int' | 'text'>('int')
  const [input, setInput] = useState('1234567890123')
  const [encoded, setEncoded] = useState('')
  const toast = useToast()

  const out = useMemo<Base62Out>(() => {
    if (mode === 'int') {
      const cleaned = input.trim()
      if (!/^\d+$/.test(cleaned)) return { ...EMPTY, error: '请输入十进制整数' }
      const value = BigInt(cleaned)
      const code = encode(value)
      return { error: '', value: code, back: decode(code)?.toString() ?? '', note: `${cleaned.length} 位十进制 → ${code.length} 位 Base62，压缩约 ${((1 - code.length / cleaned.length) * 100).toFixed(0)}%` }
    }
    const source = encoded.trim()
    if (source) {
      if (!/^[0-9A-Za-z]+$/.test(source)) return { ...EMPTY, error: 'Base62 串只能包含 0-9、A-Z、a-z' }
      const value = decode(source)
      return { error: '', value: value === null ? '' : value.toString(), back: '', note: `Base62 ${source.length} 位 → 十进制 ${value === null ? '?' : value.toString().length} 位` }
    }
    if (!input) return { error: '', value: '', back: '', note: '输入文本，或在下方粘贴 Base62 串反解' }
    const bytes = new TextEncoder().encode(input)
    let acc = 0n
    for (const byte of bytes) acc = (acc << 8n) | BigInt(byte)
    const code = encode(acc)
    return { error: '', value: code, back: '', note: `文本 ${bytes.length} 字节 → Base62 ${code.length} 位（整串当作一个大整数）` }
  }, [mode, input, encoded])

  return (
    <ToolLayout title="Base62 编解码" description="把数据库自增 ID 变成不暴露量的短码，或把一串字节压成 62 进制">
      <Panel
        title="模式"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'int' | 'text')}
            options={[
              { value: 'int', label: '整数 ↔ Base62' },
              { value: 'text', label: '文本 → Base62' },
            ]}
          />
        }
      >
        {mode === 'int' ? (
          <Field label="十进制整数" hint="支持 BigInt，位数不限">
            <Input value={input} onChange={setInput} placeholder="1234567890123" ariaLabel="整数" />
          </Field>
        ) : (
          <div className="stack" style={{ gap: 12 }}>
            <Field label="文本" hint="按 UTF-8 编码后整体转成一个大整数">
              <TextBox value={input} onChange={setInput} rows={3} placeholder="hello" />
            </Field>
            <Field label="或粘贴 Base62 串反解" hint="只含 0-9 a-z A-Z">
              <Input value={encoded} onChange={setEncoded} placeholder="abc123" ariaLabel="Base62 串" />
            </Field>
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button variant="ghost" disabled={!out.value} onClick={() => copyText(out.value).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.value} rows={4} />
            <p className="faint mono" style={{ marginTop: 10 }}>{out.note}</p>
            {out.back && <p className="faint mono">往返校验：{out.back}</p>}
          </>
        )}
      </Panel>

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          字母表为 <code className="mono">0-9 A-Z a-z</code>（62 个字符），与部分实现的 “a-zA-Z0-9” 顺序不同，
          跨系统对接时务必确认字母表。整数编码没有校验位，写短链时建议再拼一位校验或签名，避免直接暴露自增序列。
        </p>
      </Panel>
    </ToolLayout>
  )
}
