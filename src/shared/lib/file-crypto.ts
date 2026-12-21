/**
 * 文件加密容器格式（带认证）
 *
 * 布局（小端）：
 *   MAGIC(8) | VERSION(1) | SALT_LEN(1) | SALT | IV_LEN(1) | IV |
 *   AAD_LEN(2) | AAD(UTF-8 JSON) | CIPHERTEXT(+GCM tag)
 *
 * 使用 AES-256-GCM（AEAD），AAD 中绑定文件名/大小/类型，
 * 任何对头部或密文的篡改都会导致 GCM 标签校验失败。
 */

const MAGIC = new Uint8Array([0x54, 0x46, 0x45, 0x4e, 0x43, 0x52, 0x59, 0x50]) // "TFENCRYP"
const VERSION = 1
const ITERATIONS = 150000
const enc = new TextEncoder()
const dec = new TextDecoder()

export interface FileMeta {
  name: string
  type: string
  size: number
}

export interface EncryptedFile {
  blob: Blob
  meta: FileMeta
}

async function deriveKey(password: string, salt: Uint8Array, usage: 'encrypt' | 'decrypt'): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  )
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((n, a) => n + a.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const a of arrays) { out.set(a, offset); offset += a.length }
  return out
}

function aadBytes(meta: FileMeta): Uint8Array {
  return enc.encode(JSON.stringify({ n: meta.name, t: meta.type, s: meta.size }))
}

export async function encryptFile(file: File, password: string): Promise<EncryptedFile> {
  const meta: FileMeta = { name: file.name, type: file.type, size: file.size }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const aad = aadBytes(meta)
  const key = await deriveKey(password, salt, 'encrypt')
  const plain = new Uint8Array(await file.arrayBuffer())
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as BufferSource, additionalData: aad as BufferSource },
      key,
      plain,
    ),
  )

  const aadLen = new Uint8Array(2)
  new DataView(aadLen.buffer).setUint16(0, aad.length, true)
  const container = concat(
    MAGIC,
    new Uint8Array([VERSION]),
    new Uint8Array([salt.length]), salt,
    new Uint8Array([iv.length]), iv,
    aadLen, aad,
    cipher,
  )
  return { blob: new Blob([container as BlobPart], { type: 'application/octet-stream' }), meta }
}

export async function decryptFile(
  encrypted: File,
  password: string,
): Promise<{ blob: Blob; meta: FileMeta }> {
  const data = new Uint8Array(await encrypted.arrayBuffer())

  // 头部最小长度：8 magic + 1 ver + 1 saltLen + 16 salt + 1 ivLen + 12 iv + 2 aadLen
  if (data.length < 41) throw new Error('文件过短，不是有效的加密容器')
  for (let i = 0; i < MAGIC.length; i++) {
    if (data[i] !== MAGIC[i]) throw new Error('文件格式不正确（magic 不匹配）')
  }
  const version = data[8]
  if (version !== VERSION) throw new Error(`不支持的容器版本：${version}`)

  let pos = 9
  const saltLen = data[pos++]
  const salt = data.slice(pos, pos + saltLen); pos += saltLen
  const ivLen = data[pos++]
  const iv = data.slice(pos, pos + ivLen); pos += ivLen
  const aadLen = new DataView(data.buffer, data.byteOffset + pos, 2).getUint16(0, true); pos += 2
  const aad = data.slice(pos, pos + aadLen); pos += aadLen
  const cipher = data.slice(pos)

  let meta: FileMeta
  try {
    const parsed = JSON.parse(dec.decode(aad))
    meta = { name: parsed.n ?? 'decrypted.bin', type: parsed.t ?? 'application/octet-stream', size: parsed.s ?? 0 }
  } catch {
    throw new Error('文件名元数据损坏')
  }

  const key = await deriveKey(password, salt, 'decrypt')
  let plain: ArrayBuffer
  try {
    plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource, additionalData: aad as BufferSource },
      key,
      cipher as BufferSource,
    )
  } catch {
    throw new Error('解密失败：口令错误，或文件已被篡改')
  }
  return { blob: new Blob([plain], { type: meta.type || 'application/octet-stream' }), meta }
}

/** 把 Uint8Array 安全地转成 Blob（兼容 TS 5.7 的 ArrayBufferLike 类型） */
export function bytesToBlob(bytes: Uint8Array, type = 'application/octet-stream'): Blob {
  const copy = new Uint8Array(bytes.length)
  copy.set(bytes)
  return new Blob([copy.buffer as ArrayBuffer], { type })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const ENCRYPTION_ITERATIONS = ITERATIONS
