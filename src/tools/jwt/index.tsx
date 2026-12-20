import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './jwt.module.css'

function b64urlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

function b64urlDecode(input: string): string {
  return new TextDecoder().decode(b64urlToBytes(input))
}

function bytesToB64url(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function formatTime(seconds: number): string {
  const date = new Date(seconds * 1000)
  if (Number.isNaN(date.getTime())) return '无效时间'
  return date.toLocaleString('zh-CN', { hour12: false })
}

const TIME_CLAIMS: Record<string, string> = {
  exp: '过期时间',
  iat: '签发时间',
  nbf: '生效时间',
  auth_time: '认证时间',
  updated_at: '更新时间',
}

export default function JwtTool() {
  const [token, setToken] = useState('')
  const [secret, setSecret] = useState('')
  const [verifyState, setVerifyState] = useState<'' | 'valid' | 'invalid' | 'error'>('')
  const [verifyMessage, setVerifyMessage] = useState('')
  const toast = useToast()

  const parsed = useMemo(() => {
    const raw = token.trim()
    if (!raw) return null
    const parts = raw.split('.')
    if (parts.length < 2) return { error: '不是合法的 JWT：至少需要 Header 与 Payload 两段' } as const
    try {
      const header = JSON.parse(b64urlDecode(parts[0])) as Record<string, unknown>
      const payload = JSON.parse(b64urlDecode(parts[1])) as Record<string, unknown>
      return { header, payload, signature: parts[2] ?? '', parts } as const
    } catch (error) {
      return { error: error instanceof Error ? error.message : '解析失败，检查 token 是否完整' } as const
    }
  }, [token])

  const timeClaims = useMemo(() => {
    if (!parsed || 'error' in parsed) return []
    return Object.entries(parsed.payload)
      .filter(([key, value]) => key in TIME_CLAIMS && typeof value === 'number')
      .map(([key, value]) => ({ key, label: TIME_CLAIMS[key], value: value as number }))
  }, [parsed])

  const now = Math.floor(Date.now() / 1000)
  const expClaim =
    parsed && !('error' in parsed) && typeof parsed.payload.exp === 'number'
      ? parsed.payload.exp
      : null
  const expired = expClaim !== null && expClaim < now

  const headerText = parsed && !('error' in parsed) ? JSON.stringify(parsed.header, null, 2) : ''
  const payloadText = parsed && !('error' in parsed) ? JSON.stringify(parsed.payload, null, 2) : ''

  const verify = async () => {
    if (!parsed || 'error' in parsed) return
    const alg = String(parsed.header.alg ?? '')
    if (!/^HS(256|384|512)$/.test(alg)) {
      setVerifyState('error')
      setVerifyMessage(`当前仅支持 HMAC 系列（HS256/HS384/HS512），该 token 使用 ${alg || '未知'} 算法`)
      return
    }
    if (!secret) {
      setVerifyState('error')
      setVerifyMessage('请先填写签名密钥')
      return
    }
    try {
      const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        { name: 'HMAC', hash: `SHA-${alg.slice(2)}` },
        false,
        ['sign'],
      )
      const signature = await crypto.subtle.sign(
        'HMAC',
        key,
        new TextEncoder().encode(`${parsed.parts[0]}.${parsed.parts[1]}`),
      )
      const expected = bytesToB64url(new Uint8Array(signature))
      if (expected === parsed.signature) {
        setVerifyState('valid')
        setVerifyMessage('签名校验通过，token 未被篡改')
      } else {
        setVerifyState('invalid')
        setVerifyMessage('签名不匹配，密钥错误或内容已被修改')
      }
    } catch (error) {
      setVerifyState('error')
      setVerifyMessage(error instanceof Error ? error.message : '校验失败')
    }
  }

  return (
    <ToolLayout title="JWT 解析" description="本地解码 token 内容，不会发送到任何服务器；支持 HS 系列签名校验">
      <Panel title="JWT Token">
        <TextBox
          value={token}
          onChange={(value) => {
            setToken(value)
            setVerifyState('')
            setVerifyMessage('')
          }}
          placeholder="粘贴 eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.…"
          rows={5}
        />
      </Panel>

      {parsed && 'error' in parsed && (
        <div className={styles.error}>
          <strong>无法解析</strong>
          <span>{parsed.error}</span>
        </div>
      )}

      {parsed && !('error' in parsed) && (
        <>
          <div className={styles.summary}>
            <span className="chip">算法 {String(parsed.header.alg ?? '未知')}</span>
            <span className="chip">类型 {String(parsed.header.typ ?? 'JWT')}</span>
            {typeof parsed.payload.exp === 'number' && (
              <span className={`chip ${expired ? 'chip-warn' : 'chip-ok'}`}>
                {expired ? '已过期' : '有效期内'}
              </span>
            )}
            <span className="chip">{parsed.signature ? '含签名段' : '无签名段'}</span>
          </div>

          <div className={styles.columns}>
            <Panel
              title="Header"
              action={
                <Button
                  variant="ghost"
                  onClick={async () => {
                    if (await copyText(headerText)) toast('已复制 Header', 'success')
                  }}
                >
                  复制
                </Button>
              }
            >
              <ResultBox value={headerText} rows={7} />
            </Panel>
            <Panel
              title="Payload"
              action={
                <Button
                  variant="ghost"
                  onClick={async () => {
                    if (await copyText(payloadText)) toast('已复制 Payload', 'success')
                  }}
                >
                  复制
                </Button>
              }
            >
              <ResultBox value={payloadText} rows={7} />
            </Panel>
          </div>

          {timeClaims.length > 0 && (
            <Panel title="时间声明">
              <div className={styles.claims}>
                {timeClaims.map((claim) => {
                  const delta = claim.value - now
                  return (
                    <div className={styles.claim} key={claim.key}>
                      <div className={styles.claimHead}>
                        <span className={styles.claimKey}>{claim.key}</span>
                        <span className={styles.claimLabel}>{claim.label}</span>
                      </div>
                      <div className={styles.claimTime}>{formatTime(claim.value)}</div>
                      <div className={styles.claimDelta}>
                        {delta >= 0
                          ? `还有 ${Math.floor(delta / 60)} 分钟`
                          : `已过去 ${Math.floor(-delta / 60)} 分钟`}
                      </div>
                    </div>
                  )
                })}
              </div>
            </Panel>
          )}

          <Panel
            title="签名校验（可选）"
            action={
              <Button onClick={verify} disabled={!parsed.signature}>
                校验签名
              </Button>
            }
          >
            <Input
              type="password"
              value={secret}
              onChange={setSecret}
              placeholder="填写 HMAC 密钥，仅在本机浏览器内使用"
            />
            {verifyMessage && (
              <div
                className={`${styles.verify} ${
                  verifyState === 'valid' ? styles.verifyOk : styles.verifyBad
                }`}
              >
                {verifyMessage}
              </div>
            )}
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
