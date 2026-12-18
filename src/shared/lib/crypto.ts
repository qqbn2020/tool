/** 十六进制编码 */
function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** SHA 系列：使用浏览器原生 Web Crypto */
export async function sha(text: string, algo: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'): Promise<string> {
  const data = new TextEncoder().encode(text)
  const buffer = await crypto.subtle.digest(algo, data)
  return toHex(new Uint8Array(buffer))
}

/** MD5 纯 JS 实现（Web Crypto 不提供 MD5） */
export function md5(input: string): string {
  const bytes = new TextEncoder().encode(input)
  const len = bytes.length
  const bitLen = len * 8

  // 填充：0x80 + 若干 0 + 64 位长度（小端）
  const paddedLen = (((len + 8) >> 6) + 1) << 6
  const msg = new Uint8Array(paddedLen)
  msg.set(bytes)
  msg[len] = 0x80
  const view = new DataView(msg.buffer)
  view.setUint32(paddedLen - 8, bitLen >>> 0, true)
  view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000), true)

  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ]
  const K = new Uint32Array(64)
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476

  for (let off = 0; off < paddedLen; off += 64) {
    const M = new Uint32Array(16)
    const dv = new DataView(msg.buffer, off, 64)
    for (let i = 0; i < 16; i++) M[i] = dv.getUint32(i * 4, true)

    let A = a0, B = b0, C = c0, D = d0
    for (let i = 0; i < 64; i++) {
      let f: number, g: number
      if (i < 16) { f = (B & C) | (~B & D); g = i }
      else if (i < 32) { f = (D & B) | (~D & C); g = (5 * i + 1) % 16 }
      else if (i < 48) { f = B ^ C ^ D; g = (3 * i + 5) % 16 }
      else { f = C ^ (B | ~D); g = (7 * i) % 16 }
      f = (f + A + K[i] + M[g]) >>> 0
      A = D; D = C; C = B
      const rot = (((f << S[i]) | (f >>> (32 - S[i]))) >>> 0)
      B = (B + rot) >>> 0
    }
    a0 = (a0 + A) >>> 0
    b0 = (b0 + B) >>> 0
    c0 = (c0 + C) >>> 0
    d0 = (d0 + D) >>> 0
  }

  const out = new Uint8Array(16)
  const odv = new DataView(out.buffer)
  odv.setUint32(0, a0, true)
  odv.setUint32(4, b0, true)
  odv.setUint32(8, c0, true)
  odv.setUint32(12, d0, true)
  return toHex(out)
}
