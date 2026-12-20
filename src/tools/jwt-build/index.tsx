import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const b64url = (bytes: Uint8Array): string => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const encodeJson = (text: string): string => b64url(new TextEncoder().encode(text))

const sign = async (algorithm: 'HS256' | 'HS384' | 'HS512', secret: string, data: string): Promise<string> => {
  const hash = algorithm === 'HS256' ? 'SHA-256' : algorithm === 'HS384' ? 'SHA-384' : 'SHA-512'
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))
  return b64url(new Uint8Array(signature))
}

export default function JwtBuildTool() {
  const [algorithm, setAlgorithm] = useState<'HS256' | 'HS384' | 'HS512'>('HS256')
  const [secret, setSecret] = useState('your-256-bit-secret')
  const [header, setHeader] = useState('{\n  "alg": "HS256",\n  "typ": "JWT"\n}')
  const [payload, setPayload] = useState('{\n  "sub": "1001",\n  "name": "admin",\n  "role": "admin"\n}')
  const [ttl, setTtl] = useState('3600')
  const [state, setState] = useState<{ token: string; error: string; parts: string[] }>({ token: '', error: '', parts: [] })
  const toast = useToast()

  const headerPreview = useMemo(() => {
    try {
      const parsed = JSON.parse(header) as Record<string, unknown>
      return { ...parsed, alg: algorithm, typ: parsed.typ ?? 'JWT' }
    } catch {
      return null
    }
  }, [header, algorithm])

  const run = async () => {
    try {
      const head = JSON.parse(header) as Record<string, unknown>
      const body = JSON.parse(payload) as Record<string, unknown>
      const seconds = Number(ttl)
      const now = Math.floor(Date.now() / 1000)
      const finalBody: Record<string, unknown> = { ...body, iat: body.iat ?? now }
      if (Number.isFinite(seconds) && seconds > 0) finalBody.exp = body.exp ?? now + seconds
      const head64 = encodeJson(JSON.stringify({ ...head, alg: algorithm, typ: head.typ ?? 'JWT' }))
      const body64 = encodeJson(JSON.stringify(finalBody))
      const data = `${head64}.${body64}`
      const signature = await sign(algorithm, secret, data)
      setState({ token: `${data}.${signature}`, error: '', parts: [head64, body64, signature] })
    } catch (err) {
      setState({ token: '', error: err instanceof Error ? err.message : '签名失败', parts: [] })
    }
  }

  return (
    <ToolLayout title="JWT 生成与签名" description="接口联调时后端还没好：先在本地签一个合法的 HS256 token 用着">
      <Panel
        title="输入"
        action={
          <Segmented
            value={algorithm}
            onChange={(value) => setAlgorithm(value as 'HS256' | 'HS384' | 'HS512')}
            options={[
              { value: 'HS256', label: 'HS256' },
              { value: 'HS384', label: 'HS384' },
              { value: 'HS512', label: 'HS512' },
            ]}
          />
        }
      >
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="Header" hint="alg 会按上方选择覆盖">
            <TextBox value={header} onChange={setHeader} rows={4} />
          </Field>
          <Field label="Payload" hint="iat/exp 留空会自动补">
            <TextBox value={payload} onChange={setPayload} rows={4} />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="密钥" inline hint="HMAC 对称密钥，仅在本机使用">
            <Input value={secret} onChange={setSecret} ariaLabel="密钥" />
          </Field>
          <Field label="有效期（秒）" inline hint="0 表示不加 exp">
            <Input value={ttl} onChange={setTtl} type="number" min={0} ariaLabel="有效期" />
          </Field>
          <Button onClick={() => void run()}>生成 Token</Button>
        </div>
        {headerPreview && (
          <p className="faint mono" style={{ marginTop: 10, fontSize: 12.5 }}>
            实际 header：{JSON.stringify(headerPreview)}
          </p>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            variant="ghost"
            disabled={!state.token}
            onClick={() => copyText(state.token).then((ok) => toast(ok ? '已复制 token' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制 Token
          </Button>
        }
      >
        {state.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{state.error}</p>
        ) : state.token ? (
          <>
            <ResultBox value={state.token} rows={4} />
            <table className="data-table" style={{ marginTop: 12 }}>
              <tbody>
                <tr>
                  <td style={{ width: 120 }}>Header</td>
                  <td className="mono" style={{ wordBreak: 'break-all', fontSize: 12.5 }}>{state.parts[0]}</td>
                </tr>
                <tr>
                  <td>Payload</td>
                  <td className="mono" style={{ wordBreak: 'break-all', fontSize: 12.5 }}>{state.parts[1]}</td>
                </tr>
                <tr>
                  <td>Signature</td>
                  <td className="mono" style={{ wordBreak: 'break-all', fontSize: 12.5 }}>{state.parts[2]}</td>
                </tr>
                <tr>
                  <td>长度</td>
                  <td className="mono">{state.token.length} 字符</td>
                </tr>
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              用 <code className="mono">Authorization: Bearer &lt;token&gt;</code> 发送。密钥只在本页内存里，
              不会外传，但别把生产密钥贴进任何网页。
            </p>
          </>
        ) : (
          <p className="faint" style={{ margin: 0 }}>点「生成 Token」后在这里显示</p>
        )}
      </Panel>
    </ToolLayout>
  )
}
