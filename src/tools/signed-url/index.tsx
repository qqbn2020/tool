import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const encoder = new TextEncoder()

const toHex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('')

const toBase64Url = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const toBuffer = (text: string) => encoder.encode(text).slice().buffer as ArrayBuffer

const sign = async (secret: string, message: string, encoding: 'hex' | 'base64url') => {
  const key = await crypto.subtle.importKey('raw', toBuffer(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, toBuffer(message))
  return encoding === 'hex' ? toHex(signature) : toBase64Url(signature)
}

const parseParams = (text: string) => {
  const pairs: Array<[string, string]> = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const index = line.indexOf('=')
    if (index === -1) {
      pairs.push([line, ''])
    } else {
      pairs.push([line.slice(0, index).trim(), line.slice(index + 1).trim()])
    }
  }
  return pairs
}

export default function SignedUrlTool() {
  const [base, setBase] = useState('https://api.example.com/files/report.pdf')
  const [params, setParams] = useState('user=42\nfile=report.pdf')
  const [secret, setSecret] = useState('my-secret-key')
  const [ttl, setTtl] = useState('600')
  const [encoding, setEncoding] = useState<'hex' | 'base64url'>('hex')
  const [expires, setExpires] = useState('')
  const [output, setOutput] = useState('')

  const [verifyUrl, setVerifyUrl] = useState('')
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; message: string } | null>(null)

  const toast = useToast()

  const canonical = useMemo(() => {
    const pairs = parseParams(params)
    if (expires.trim()) pairs.push(['expires', expires.trim()])
    const sorted = [...pairs].sort((a, b) => a[0].localeCompare(b[0]))
    const query = sorted.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&')
    return { query, sorted }
  }, [params, expires])

  useEffect(() => {
    let alive = true
    const run = async () => {
      if (!secret) {
        setOutput('请填写签名密钥')
        return
      }
      const message = `${base}?${canonical.query}`
      try {
        const signature = await sign(secret, message, encoding)
        if (!alive) return
        setOutput(`${message}&signature=${signature}`)
      } catch {
        if (alive) setOutput('签名失败，当前浏览器可能不支持 WebCrypto（需要 https 或 localhost）')
      }
    }
    void run()
    return () => {
      alive = false
    }
  }, [base, canonical, secret, encoding])

  const applyTtl = () => {
    const seconds = Math.max(1, Number(ttl) || 600)
    setExpires(String(Math.floor(Date.now() / 1000) + seconds))
    toast('已写入过期时间戳', 'info')
  }

  const verify = async () => {
    const target = verifyUrl.trim() || output
    if (!target) {
      setVerifyResult({ ok: false, message: '没有可验证的链接' })
      return
    }
    try {
      const url = new URL(target)
      const provided = url.searchParams.get('signature')
      if (!provided) {
        setVerifyResult({ ok: false, message: '链接里没有 signature 参数' })
        return
      }
      url.searchParams.delete('signature')
      const message = url.toString()
      const expected = await sign(secret, message, provided.length === 64 ? 'hex' : 'base64url')
      const match = expected === provided
      const expiresValue = url.searchParams.get('expires')
      let expired = false
      if (expiresValue) expired = Number(expiresValue) * 1000 < Date.now()
      setVerifyResult({
        ok: match && !expired,
        message: !match
          ? '签名不匹配：参数被改过或密钥不同'
          : expired
            ? '签名正确，但链接已过期'
            : '签名正确且未过期',
      })
    } catch {
      setVerifyResult({ ok: false, message: '链接格式不合法' })
    }
  }

  return (
    <ToolLayout
      title="签名 URL 生成"
      description="按参数名排序拼接后用 HMAC-SHA256 签名，生成可限时访问的带签链接；签名覆盖全部查询参数，改任何一个都会失效。密钥只在浏览器内使用。"
    >
      <Panel title="链接">
        <Field label="基础地址">
          <Input value={base} onChange={setBase} placeholder="https://api.example.com/files/report.pdf" />
        </Field>
        <Field label="查询参数" hint="每行一个 key=value，会自动按 key 排序">
          <TextBox value={params} onChange={setParams} rows={4} />
        </Field>
        <div className="grid2">
          <Field label="签名密钥">
            <Input value={secret} onChange={setSecret} type="password" placeholder="secret" />
          </Field>
          <Field label="签名编码">
            <Segmented
              value={encoding}
              onChange={value => setEncoding(value as 'hex' | 'base64url')}
              options={[
                { value: 'hex', label: 'hex' },
                { value: 'base64url', label: 'base64url' },
              ]}
            />
          </Field>
          <Field label="有效期（秒）">
            <div className="row" style={{ gap: 8 }}>
              <Input value={ttl} onChange={setTtl} type="number" min={1} ariaLabel="有效期秒" />
              <Button variant="ghost" onClick={applyTtl}>写入</Button>
            </div>
          </Field>
          <Field label="过期时间戳（秒）" hint="留空表示长期有效">
            <Input value={expires} onChange={setExpires} placeholder="1766...." ariaLabel="过期时间戳" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="签名后的链接"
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
        <ResultBox value={output} rows={5} />
        <div className="faint" style={{ marginTop: 8 }}>
          待签字符串：{base}?{canonical.query}
        </div>
      </Panel>

      <Panel title="验证">
        <Field label="要验证的链接" hint="留空则验证上面生成的链接">
          <Input value={verifyUrl} onChange={setVerifyUrl} placeholder="粘贴带 signature 的完整链接" />
        </Field>
        <Button onClick={() => void verify()}>验证签名</Button>
        {verifyResult && (
          <div style={{ marginTop: 10, color: verifyResult.ok ? 'var(--success)' : 'var(--danger)' }}>
            {verifyResult.ok ? '✓ ' : '✗ '}
            {verifyResult.message}
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>参数必须先排序再拼接，服务端用同样规则重算才能对上；顺序不同签名就不同。</li>
          <li>这是教学与自建接口用的简化方案，与 AWS SigV4、阿里云 OSS 的签名算法不同。</li>
          <li>密钥只做浏览器内计算，不会发往任何服务器；但把密钥写在网页里本身不安全，正式环境请交给后端。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
