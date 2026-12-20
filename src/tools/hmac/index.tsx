import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toHex = (buffer: ArrayBuffer): string =>
  [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

const toBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

const encoder = new TextEncoder()

export default function HmacTool() {
  const [algorithm, setAlgorithm] = useState<'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'>('SHA-256')
  const [key, setKey] = useState('toolhub-secret')
  const [message, setMessage] = useState('{"orderId":1001,"amount":99.00}')
  const [hex, setHex] = useState('')
  const [base64, setBase64] = useState('')
  const [error, setError] = useState('')

  const [password, setPassword] = useState('correct horse battery staple')
  const [salt, setSalt] = useState('toolhub-salt')
  const [iterations, setIterations] = useState('100000')
  const [derived, setDerived] = useState('')
  const toast = useToast()

  useEffect(() => {
    let alive = true
    const run = async () => {
      try {
        const cryptoKey = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: algorithm }, false, ['sign'])
        const signature = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message))
        if (!alive) return
        setHex(toHex(signature))
        setBase64(toBase64(signature))
        setError('')
      } catch (err) {
        if (!alive) return
        setHex('')
        setBase64('')
        setError(err instanceof Error ? err.message : '计算失败（需要 https 或 localhost 环境）')
      }
    }
    void run()
    return () => {
      alive = false
    }
  }, [algorithm, key, message])

  useEffect(() => {
    let alive = true
    const run = async () => {
      try {
        const baseKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: encoder.encode(salt), iterations: Math.max(1, Math.min(1000000, Number(iterations) || 100000)), hash: 'SHA-256' },
          baseKey,
          256,
        )
        if (alive) setDerived(toHex(bits))
      } catch {
        if (alive) setDerived('')
      }
    }
    void run()
    return () => {
      alive = false
    }
  }, [password, salt, iterations])

  return (
    <ToolLayout title="HMAC 签名" description="调第三方 API 老是被说签名不对？在这里对一遍 hex，就能看出是 key 编码还是算法选错了">
      <Panel
        title="HMAC"
        action={
          <Segmented
            value={algorithm}
            onChange={(value) => setAlgorithm(value as 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512')}
            options={[
              { value: 'SHA-1', label: 'SHA-1' },
              { value: 'SHA-256', label: 'SHA-256' },
              { value: 'SHA-384', label: 'SHA-384' },
              { value: 'SHA-512', label: 'SHA-512' },
            ]}
          />
        }
      >
        <Field label="密钥（secret key）" hint="按 UTF-8 字节参与计算，不是先做 base64 再算">
          <Input value={key} onChange={setKey} placeholder="your secret" ariaLabel="密钥" />
        </Field>
        <Field label="待签名内容">
          <TextBox value={message} onChange={setMessage} rows={5} placeholder="待签名的原文" />
        </Field>
        {error && <p className="faint" style={{ marginTop: 10, color: 'var(--danger)' }}>{error}</p>}
      </Panel>

      <Panel
        title="签名结果"
        action={
          <Button
            variant="ghost"
            onClick={() => copyText(hex).then((ok) => toast(ok ? '已复制 hex' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制 hex
          </Button>
        }
      >
        <p className="faint" style={{ margin: '0 0 6px' }}>Hex</p>
        <ResultBox value={hex} rows={3} />
        <p className="faint" style={{ margin: '12px 0 6px' }}>Base64</p>
        <ResultBox value={base64} rows={3} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          服务端报签名不一致，八成是这几件事：参与签名的字符串被重新排过序、多了空格或末尾换行、时间戳精度不同、
          编码不是 UTF-8（比如 PHP 那边对数组做了 http_build_query）。
        </p>
      </Panel>

      <Panel title="PBKDF2 密钥派生（SHA-256，32 字节）">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="密码" inline>
            <Input value={password} onChange={setPassword} placeholder="password" ariaLabel="PBKDF2 密码" />
          </Field>
          <Field label="盐" inline>
            <Input value={salt} onChange={setSalt} placeholder="salt" ariaLabel="PBKDF2 盐" />
          </Field>
          <Field label="迭代次数" inline hint="建议 ≥ 10 万">
            <Input value={iterations} onChange={setIterations} type="number" min={1} max={1000000} ariaLabel="迭代次数" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <ResultBox value={derived} rows={2} />
        </div>
      </Panel>
    </ToolLayout>
  )
}
