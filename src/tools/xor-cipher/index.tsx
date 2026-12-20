import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const toHex = (bytes: number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')

const fromHex = (hex: string): number[] => {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '')
  if (clean.length % 2 !== 0) throw new Error('十六进制长度需为偶数')
  const bytes: number[] = []
  for (let index = 0; index < clean.length; index += 2) bytes.push(parseInt(clean.slice(index, index + 2), 16))
  return bytes
}

const toBase64 = (bytes: number[]): string => {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

const fromBase64 = (value: string): number[] => Array.from(atob(value.trim()), (char) => char.charCodeAt(0))

export default function XorCipherTool() {
  const [mode, setMode] = useState<'enc' | 'dec'>('enc')
  const [format, setFormat] = useState<'hex' | 'base64'>('hex')
  const [text, setText] = useState('hello toolhub')
  const [key, setKey] = useState('key')
  const toast = useToast()

  const { output, error } = useMemo(() => {
    const encoder = new TextEncoder()
    const keyBytes = encoder.encode(key)
    if (!keyBytes.length) return { output: '', error: '密钥不能为空' }
    try {
      const input = mode === 'enc' ? Array.from(encoder.encode(text)) : format === 'hex' ? fromHex(text) : fromBase64(text)
      const result = input.map((byte, index) => byte ^ keyBytes[index % keyBytes.length])
      if (mode === 'enc') {
        return { output: format === 'hex' ? toHex(result) : toBase64(result), error: '' }
      }
      const decoded = new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(result))
      return { output: decoded, error: '' }
    } catch (err) {
      return { output: '', error: (err as Error).message }
    }
  }, [mode, format, text, key])

  return (
    <ToolLayout title="XOR 加解密" description="按字节循环异或密钥，加密输出十六进制或 Base64，解密反向还原">
      <Panel
        title="参数"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'enc', label: '加密' },
              { value: 'dec', label: '解密' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="密钥（文本）" inline>
            <Input value={key} onChange={setKey} placeholder="key" ariaLabel="密钥" />
          </Field>
          <Segmented
            value={format}
            onChange={setFormat}
            options={[
              { value: 'hex', label: '十六进制' },
              { value: 'base64', label: 'Base64' },
            ]}
          />
        </div>
      </Panel>

      <Panel
        title={mode === 'enc' ? '明文' : `密文（${format === 'hex' ? '十六进制' : 'Base64'}）`}
        action={
          <Button
            variant="ghost"
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制结果
          </Button>
        }
      >
        <TextBox value={text} onChange={setText} rows={5} mono placeholder={mode === 'enc' ? '输入明文' : '粘贴密文'} />
        {error ? (
          <p className="faint" style={{ marginTop: 10 }}>{error}</p>
        ) : (
          <div className="mono" style={{ marginTop: 12, padding: '14px 16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--surface-2)', fontSize: 13.5, lineHeight: 1.9, wordBreak: 'break-all' }}>
            {output || '—'}
          </div>
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          XOR 只是编码级混淆，不具备真正加密强度，请勿用于保护敏感数据。
        </p>
      </Panel>
    </ToolLayout>
  )
}
