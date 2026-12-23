/**
 * JWT 验签：全部在浏览器本地用 Web Crypto 完成，密钥不出本机。
 * 算法由界面显式选择（不盲信 token header 的 alg），避免 alg 混淆这类经典攻击。
 */

export type KeyKind = 'secret' | 'pem' | 'jwk'

export interface JwtParts {
  header: Record<string, unknown>
  payload: Record<string, unknown>
  headerText: string
  payloadText: string
  signatureBytes: Uint8Array<ArrayBuffer>
  signingInput: string
}

export interface ClaimRow {
  key: string
  raw: string
  human: string
  state: 'ok' | 'warn' | 'error' | 'plain'
}

export interface VerifyResult {
  ok: boolean
  reason: string
  alg: string
  /** 签名解出/校验所用的密钥描述，例如 "HMAC-SHA256" */
  keyLabel: string
}

const ALGS = ['HS256', 'HS384', 'HS512', 'RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384', 'ES512'] as const
export type JwtAlg = (typeof ALGS)[number]

export const JWT_ALGS: string[] = [...ALGS]

const HASHES: Record<string, 'SHA-256' | 'SHA-384' | 'SHA-512'> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
  RS256: 'SHA-256',
  RS384: 'SHA-384',
  RS512: 'SHA-512',
  PS256: 'SHA-256',
  PS384: 'SHA-384',
  PS512: 'SHA-512',
  ES256: 'SHA-256',
  ES384: 'SHA-384',
  ES512: 'SHA-512',
}

const CURVES: Record<string, string> = { ES256: 'P-256', ES384: 'P-384', ES512: 'P-521' }

export function decodeBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const normalized = text.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) throw new Error('Base64URL 含非法字符')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  let binary: string
  try {
    binary = atob(padded)
  } catch {
    throw new Error('Base64URL 解码失败，token 可能被截断')
  }
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

export const bytesToHex = (bytes: Uint8Array<ArrayBuffer>): string =>
  Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')

const decodeJsonSegment = (segment: string, name: string): { value: Record<string, unknown>; text: string } => {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(decodeBase64Url(segment))
  } catch {
    throw new Error(`${name} 不是合法的 UTF-8 文本`)
  }
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error(`${name} 不是合法 JSON：${text.slice(0, 80)}`)
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${name} 应该是 JSON 对象`)
  return { value: value as Record<string, unknown>, text: JSON.stringify(value, null, 2) }
}

export function parseJwt(token: string): JwtParts {
  const trimmed = token.trim().replace(/^Bearer\s+/i, '')
  if (!trimmed) throw new Error('请先粘贴 JWT')
  const parts = trimmed.split('.')
  if (parts.length !== 3) throw new Error(`JWT 应该有 3 段（header.payload.signature），当前 ${parts.length} 段`)
  const header = decodeJsonSegment(parts[0], 'Header')
  const payload = decodeJsonSegment(parts[1], 'Payload')
  return {
    header: header.value,
    payload: payload.value,
    headerText: header.text,
    payloadText: payload.text,
    signatureBytes: decodeBase64Url(parts[2]),
    signingInput: `${parts[0]}.${parts[1]}`,
  }
}

const pemToBytes = (pem: string): Uint8Array<ArrayBuffer> => {
  const body = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
  if (!body) throw new Error('PEM 内容为空')
  const binary = atob(body)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

const importVerifyKey = async (alg: string, keyKind: KeyKind, keyText: string): Promise<CryptoKey> => {
  const hash = HASHES[alg]
  const subtle = crypto.subtle
  if (!hash) throw new Error(`不支持的算法 ${alg}`)

  if (keyKind === 'secret') {
    if (!keyText) throw new Error('请填写 HMAC 密钥')
    const raw = new TextEncoder().encode(keyText)
    return subtle.importKey('raw', raw, { name: 'HMAC', hash }, false, ['verify'])
  }

  if (keyKind === 'jwk') {
    let jwk: Record<string, unknown>
    try {
      jwk = JSON.parse(keyText) as Record<string, unknown>
    } catch {
      throw new Error('JWK 不是合法 JSON')
    }
    if (jwk.keys && Array.isArray(jwk.keys)) throw new Error('这是 JWKS（含 keys 数组），请先把要用的那把公钥单独复制出来')
    // 避免 alg/key_ops 与目标算法冲突导致导入失败
    const cleaned: Record<string, unknown> = { ...jwk }
    delete cleaned.alg
    delete cleaned.key_ops
    delete cleaned.ext
    delete cleaned.use
    if (cleaned.d && !cleaned.kty) throw new Error('JWK 缺少 kty 字段')
    try {
      if (alg.startsWith('HS')) {
        if (cleaned.kty !== 'oct') throw new Error('HMAC 验签需要 kty=oct 的对称 JWK，或直接选「共享密钥」模式')
        return await subtle.importKey('jwk', cleaned, { name: 'HMAC', hash }, false, ['verify'])
      }
      if (alg.startsWith('RS') || alg.startsWith('PS')) {
        if (cleaned.kty !== 'RSA') throw new Error(`RSA 验签需要 kty=RSA 的 JWK，当前是 ${String(cleaned.kty)}`)
        const params = alg.startsWith('PS')
          ? { name: 'RSA-PSS', hash }
          : { name: 'RSASSA-PKCS1-v1_5', hash }
        return await subtle.importKey('jwk', cleaned, params, false, ['verify'])
      }
      if (cleaned.kty !== 'EC') throw new Error(`ECDSA 验签需要 kty=EC 的 JWK，当前是 ${String(cleaned.kty)}`)
      return await subtle.importKey('jwk', cleaned, { name: 'ECDSA', namedCurve: CURVES[alg] }, false, ['verify'])
    } catch (err) {
      throw new Error(`JWK 导入失败：${err instanceof Error ? err.message : '未知原因'}`)
    }
  }

  // PEM / DER(base64)
  const bytes = pemToBytes(keyText)
  try {
    if (alg.startsWith('RS')) {
      return await subtle.importKey('spki', bytes, { name: 'RSASSA-PKCS1-v1_5', hash }, false, ['verify'])
    }
    if (alg.startsWith('PS')) {
      return await subtle.importKey('spki', bytes, { name: 'RSA-PSS', hash }, false, ['verify'])
    }
    if (alg.startsWith('ES')) {
      return await subtle.importKey('spki', bytes, { name: 'ECDSA', namedCurve: CURVES[alg] }, false, ['verify'])
    }
  } catch (err) {
    throw new Error(`公钥导入失败：${err instanceof Error ? err.message : '未知原因'}（确认是 SPKI 公钥，且曲线与算法匹配）`)
  }
  throw new Error('HMAC 算法不需要公钥，请把密钥格式切换为「共享密钥」')
}

const SALT_LENGTH: Record<string, number> = { 'SHA-256': 32, 'SHA-384': 48, 'SHA-512': 64 }

const verifyParams = (alg: string) => {
  if (alg.startsWith('HS')) return { name: 'HMAC' }
  if (alg.startsWith('RS')) return { name: 'RSASSA-PKCS1-v1_5' }
  // RFC 7518 要求 PS* 的盐长度等于哈希输出长度
  if (alg.startsWith('PS')) return { name: 'RSA-PSS', saltLength: SALT_LENGTH[HASHES[alg]] }
  return { name: 'ECDSA', hash: HASHES[alg] }
}

export async function verifyJwt(
  token: string,
  options: { alg: string; keyKind: KeyKind; keyText: string },
): Promise<{ parts: JwtParts; result: VerifyResult }> {
  const parts = parseJwt(token)
  const alg = options.alg
  if (!HASHES[alg]) throw new Error(`不支持的算法 ${alg}`)
  if (options.keyKind !== 'secret' && alg.startsWith('HS')) {
    throw new Error('HMAC 算法使用「共享密钥」模式，请把密钥格式改为共享密钥')
  }
  if (options.keyKind === 'secret' && !alg.startsWith('HS')) {
    throw new Error('非对称算法（RS/PS/ES）需要公钥，请把密钥格式切换为 PEM 或 JWK')
  }

  const key = await importVerifyKey(alg, options.keyKind, options.keyText)
  const signingBytes = new TextEncoder().encode(parts.signingInput)
  const params = verifyParams(alg)
  let ok = false
  try {
    ok = await crypto.subtle.verify(params as AlgorithmIdentifier, key, parts.signatureBytes, signingBytes)
  } catch (err) {
    throw new Error(`验签执行失败：${err instanceof Error ? err.message : '未知原因'}（P-521 等曲线需要浏览器支持）`)
  }

  const headerAlg = typeof parts.header.alg === 'string' ? parts.header.alg : ''
  const keyLabel = alg.startsWith('HS') ? `HMAC-${HASHES[alg]}` : alg.startsWith('PS') ? `RSA-PSS-${HASHES[alg]}` : alg.startsWith('RS') ? `RSA-${HASHES[alg]}` : `ECDSA-${CURVES[alg]}`

  return {
    parts,
    result: {
      ok,
      alg,
      keyLabel,
      reason: ok
        ? headerAlg && headerAlg !== alg
          ? `签名有效；注意 token 头写的是 ${headerAlg}，本次按你选择的 ${alg} 校验通过`
          : '签名有效'
        : headerAlg && headerAlg !== alg
          ? `签名无效：token 头声明 ${headerAlg}，你选的 ${alg} 与之不一致`
          : '签名无效：密钥或算法不匹配，也可能 token 被改动过',
    },
  }
}

const pad = (value: number) => String(value).padStart(2, '0')

export const formatUnix = (seconds: number): string => {
  if (!Number.isFinite(seconds)) return '—'
  const date = new Date(seconds * 1000)
  if (Number.isNaN(date.getTime())) return '—'
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** 把 payload 的注册声明翻译成人话，并标出过期/未生效 */
export function describeClaims(payload: Record<string, unknown>, nowSeconds = Math.floor(Date.now() / 1000)): ClaimRow[] {
  const rows: ClaimRow[] = []
  const timeKeys = new Set(['exp', 'iat', 'nbf', 'auth_time', 'updated_at'])
  Object.entries(payload).forEach(([key, value]) => {
    const raw = typeof value === 'string' ? value : JSON.stringify(value)
    if (timeKeys.has(key) && typeof value === 'number') {
      const human = formatUnix(value)
      if (key === 'exp') {
        const left = value - nowSeconds
        rows.push({
          key,
          raw: String(value),
          human: left >= 0 ? `${human}（还有 ${Math.floor(left / 60)} 分钟后过期）` : `${human}（已过期 ${Math.floor(-left / 60)} 分钟）`,
          state: left >= 0 ? 'ok' : 'error',
        })
        return
      }
      if (key === 'nbf') {
        const left = value - nowSeconds
        rows.push({
          key,
          raw: String(value),
          human: left <= 0 ? `${human}（已生效）` : `${human}（还要 ${Math.ceil(left / 60)} 分钟才生效）`,
          state: left <= 0 ? 'ok' : 'warn',
        })
        return
      }
      rows.push({ key, raw: String(value), human, state: 'plain' })
      return
    }
    rows.push({ key, raw: raw.length > 120 ? `${raw.slice(0, 120)}…` : raw, human: '', state: 'plain' })
  })
  return rows
}

