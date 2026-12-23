import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { checkSecretStrength, signJwt, type JwtAlg, type SignResult } from './jwt'

const SAMPLE_PAYLOAD = `{
  "sub": "1001",
  "role": "admin",
  "name": "张三"
}`

export default function JwtSignTool() {
  const [alg, setAlg] = useState<JwtAlg>('HS256')
  const [secret, setSecret] = useState('dev-only-secret-change-me-0123456789')
  const [payloadText, setPayloadText] = useState(SAMPLE_PAYLOAD)
  const [ttlSeconds, setTtlSeconds] = useState('3600')
  const [issuer, setIssuer] = useState('toolhub')
  const [audience, setAudience] = useState('')
  const [result, setResult] = useState<{ ok: true; data: SignResult } | { ok: false; error: string } | null>(null)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    signJwt({ alg, secret, payloadText, ttlSeconds: Number(ttlSeconds) || 0, issuer, audience })
      .then((data) => {
        if (!cancelled) setResult({ ok: true, data })
      })
      .catch((err: unknown) => {
        if (!cancelled) setResult({ ok: false, error: err instanceof Error ? err.message : '签名失败' })
      })
    return () => {
      cancelled = true
    }
  }, [alg, secret, payloadText, ttlSeconds, issuer, audience])

  const copy = async (text: string) => {
    const ok = await copyText(text)
    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
  }

  const secretNotes = result?.ok ? checkSecretStrength(alg, result.data.secretBits) : []

  return (
    <ToolLayout title="JWT 签发（HS 系列）" description="本地生成 HS256/384/512 的 JWT，顺手看 payload 与过期时间长什么样">
      <Panel title="参数">
        <Field label="签名算法">
          <Segmented
            value={alg}
            onChange={(value) => setAlg(value)}
            options={[
              { value: 'HS256', label: 'HS256' },
              { value: 'HS384', label: 'HS384' },
              { value: 'HS512', label: 'HS512' },
            ]}
          />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="密钥（secret）" hint="只在本机内存中参与计算">
            <Input value={secret} onChange={setSecret} ariaLabel="密钥" />
          </Field>
          <Field label="过期时间（秒）" hint="0 = 不加 exp">
            <Input value={ttlSeconds} onChange={setTtlSeconds} ariaLabel="过期时间" />
          </Field>
          <Field label="iss（签发者）">
            <Input value={issuer} onChange={setIssuer} ariaLabel="issuer" />
          </Field>
          <Field label="aud（受众，可空）">
            <Input value={audience} onChange={setAudience} ariaLabel="audience" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label="Payload（JSON 对象）">
            <TextBox value={payloadText} onChange={setPayloadText} rows={7} mono placeholder='{ "sub": "1001" }' />
          </Field>
        </div>
      </Panel>

      {result?.ok ? (
        <>
          <Panel title="Token" action={<Button variant="ghost" onClick={() => void copy(result.data.token)}>复制 Token</Button>}>
            <ResultBox value={result.data.token} rows={5} />
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              iat = {result.data.iat} · exp = {result.data.exp ?? '无'}（{result.data.expText}）
            </div>
          </Panel>

          <Panel title="分段结构">
            <div style={{ fontSize: 13, lineHeight: 2, wordBreak: 'break-all' }}>
              <div><span className="faint">header：</span><span className="mono" style={{ color: '#dc2626' }}>{result.data.header}</span></div>
              <div><span className="faint">payload：</span><span className="mono" style={{ color: '#a855f7' }}>{result.data.payload}</span></div>
              <div><span className="faint">signature：</span><span className="mono" style={{ color: '#0ea5e9' }}>{result.data.signature}</span></div>
            </div>
            <div style={{ marginTop: 10 }}>
              <ResultBox value={JSON.stringify(result.data.claims, null, 2)} rows={10} />
            </div>
            {secretNotes.length > 0 && (
              <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: 'var(--danger)' }}>
                {secretNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="PHP 校验片段" action={<Button variant="ghost" onClick={() => void copy([
            '// firebase/php-jwt',
            "use Firebase\\JWT\\JWT;",
            "use Firebase\\JWT\\Key;",
            '',
            '$decoded = JWT::decode($token, new Key($secret, \'' + alg + '\'));',
            '// $decoded->sub / $decoded->exp 自动校验过期',
          ].join('\n'))}>复制代码</Button>}>
            <ResultBox
              value={[
                '// firebase/php-jwt',
                'use Firebase\\JWT\\JWT;',
                'use Firebase\\JWT\\Key;',
                '',
                '$decoded = JWT::decode($token, new Key($secret, \'' + alg + '\'));',
                '// exp / nbf 由库自动校验，sub 等声明从 $decoded 取',
              ].join('\n')}
              rows={7}
            />
          </Panel>
        </>
      ) : result ? (
        <Panel title="签名失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      ) : (
        <Panel title="计算中">
          <div className="faint" style={{ fontSize: 13 }}>正在本地签名…</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>只支持 HS256 / HS384 / HS512（对称密钥）；RS256 / ES256 需要私钥，涉及 PEM 解析，本工具不处理。</li>
          <li>JWT 是签名不是加密：payload 任何人都能 Base64URL 解出来，绝不要放密码、手机号等敏感信息。</li>
          <li>签名在浏览器本地用 Web Crypto 完成，不发网络请求；但公开网页不适合粘贴生产密钥，请用测试密钥或临时密钥。</li>
          <li>每次修改参数都会重新计算，iat 取当前时间（秒），所以同一配置不同秒生成的 token 不同。</li>
          <li>不做校验与吊销：过期判断、签名验证请用已有的「JWT 校验」工具或服务端库。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
