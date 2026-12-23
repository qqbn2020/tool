/**
 * JWT 签发（HS256/HS384/HS512）：全部在浏览器本地用 Web Crypto 计算，不发任何网络请求。
 * 只做签名，不做加密——payload 是明文 Base64URL，可被任何人解码。
 */

export type JwtAlg = 'HS256' | 'HS384' | 'HS512'

export interface SignOptions {
  alg: JwtAlg
  secret: string
  payloadText: string
  /** 过期时间（秒），0 表示不加 exp */
  ttlSeconds: number
  /** 签发者，留空则不写 iss */
  issuer: string
  /** 受众，留空则不写 aud */
  audience: string
}

export interface SignResult {
  token: string
  header: string
  payload: string
  signature: string
  parts: number
  claims: Record<string, unknown>
  iat: number
  exp: number | null
  expText: string
  secretBits: number
}

const HASH: Record<JwtAlg, string> = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' }
const MIN_SECRET_BITS: Record<JwtAlg, number> = { HS256: 256, HS384: 384, HS512: 512 }

const base64Url = (bytes: Uint8Array): string => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const base64UrlText = (text: string): string => base64Url(new TextEncoder().encode(text))

const toIso = (seconds: number): string => {
  try {
    return new Date(seconds * 1000).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return String(seconds)
  }
}

export async function signJwt(options: SignOptions): Promise<SignResult> {
  const { alg, secret, payloadText, ttlSeconds, issuer, audience } = options

  if (!secret) throw new Error('请填写密钥')
  if (!Number.isFinite(ttlSeconds) || ttlSeconds < 0) throw new Error('过期时间不能为负')
  if (ttlSeconds > 60 * 60 * 24 * 365 * 10) throw new Error('过期时间过长（超过 10 年），请确认单位是秒')

  let payload: Record<string, unknown>
  try {
    const parsed = JSON.parse(payloadText)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('payload 必须是 JSON 对象')
    payload = parsed as Record<string, unknown>
  } catch (err) {
    throw new Error('payload 不是合法 JSON 对象：' + (err instanceof Error ? err.message : String(err)))
  }

  const iat = Math.floor(Date.now() / 1000)
  const claims: Record<string, unknown> = { ...payload, iat }
  if (ttlSeconds > 0) claims.exp = iat + Math.round(ttlSeconds)
  if (issuer.trim()) claims.iss = issuer.trim()
  if (audience.trim()) claims.aud = audience.trim()

  const headerText = JSON.stringify({ alg, typ: 'JWT' })
  const payloadJson = JSON.stringify(claims)
  const signingInput = base64UrlText(headerText) + '.' + base64UrlText(payloadJson)

  if (!globalThis.crypto?.subtle) throw new Error('当前环境不支持 Web Crypto，无法签名')

  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: HASH[alg] }, false, ['sign'])
  const signatureBytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput)))

  const signature = base64Url(signatureBytes)
  const token = signingInput + '.' + signature
  const exp = typeof claims.exp === 'number' ? claims.exp : null

  return {
    token,
    header: base64UrlText(headerText),
    payload: base64UrlText(payloadJson),
    signature,
    parts: token.split('.').length,
    claims,
    iat,
    exp,
    expText: exp ? toIso(exp) : '不设置过期（不推荐）',
    secretBits: new TextEncoder().encode(secret).length * 8,
  }
}

export function checkSecretStrength(alg: JwtAlg, secretBits: number): string[] {
  const notes: string[] = []
  const min = MIN_SECRET_BITS[alg]
  if (secretBits < min) notes.push(alg + ' 的密钥建议至少 ' + min / 8 + ' 字节（当前 ' + secretBits / 8 + ' 字节）；RFC 7518 要求密钥长度不短于哈希输出')
  if (secretBits < 128) notes.push('密钥太短，暴力破解成本极低，只适合本地调试')
  return notes
}
