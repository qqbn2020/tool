import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJ8Yl9m0o3lqk0Gk4mYw7wJ0h8vQ1r2sT3uV4wX5yZ6a user@example.com'

function md5Hex(bytes: Uint8Array): string {
  const len = bytes.length
  const bitLen = len * 8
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

  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let off = 0; off < paddedLen; off += 64) {
    const M = new Uint32Array(16)
    const dv = new DataView(msg.buffer, off, 64)
    for (let i = 0; i < 16; i++) M[i] = dv.getUint32(i * 4, true)

    let A = a0
    let B = b0
    let C = c0
    let D = d0
    for (let i = 0; i < 64; i++) {
      let f: number
      let g: number
      if (i < 16) {
        f = (B & C) | (~B & D)
        g = i
      } else if (i < 32) {
        f = (D & B) | (~D & C)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = B ^ C ^ D
        g = (3 * i + 5) % 16
      } else {
        f = C ^ (B | ~D)
        g = (7 * i) % 16
      }
      f = (f + A + K[i] + M[g]) >>> 0
      A = D
      D = C
      C = B
      const rot = ((f << S[i]) | (f >>> (32 - S[i]))) >>> 0
      B = (B + rot) >>> 0
    }
    a0 = (a0 + A) >>> 0
    b0 = (b0 + B) >>> 0
    c0 = (c0 + C) >>> 0
    d0 = (d0 + D) >>> 0
  }

  const out = new Uint8Array(16)
  const ov = new DataView(out.buffer)
  ov.setUint32(0, a0, true)
  ov.setUint32(4, b0, true)
  ov.setUint32(8, c0, true)
  ov.setUint32(12, d0, true)
  return Array.from(out)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach(byte => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function readString(bytes: Uint8Array, offset: number): { text: string; next: number; raw: Uint8Array } {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (offset + 4 > bytes.length) throw new Error('密钥数据被截断')
  const len = dv.getUint32(offset)
  if (offset + 4 + len > bytes.length) throw new Error('密钥数据被截断')
  const raw = bytes.slice(offset + 4, offset + 4 + len)
  let text = ''
  raw.forEach(byte => {
    text += String.fromCharCode(byte)
  })
  return { text, next: offset + 4 + len, raw }
}

function bitLength(bytes: Uint8Array): number {
  let i = 0
  while (i < bytes.length && bytes[i] === 0) i++
  if (i === bytes.length) return 0
  return (bytes.length - i - 1) * 8 + (Math.floor(Math.log2(bytes[i])) + 1)
}

interface Result {
  ok: boolean
  error?: string
  type?: string
  comment?: string
  bits?: number
  sha256?: string
  md5?: string
  sha1?: string
  blobBytes?: number
}

export default function SshFingerprintTool() {
  const toast = useToast()
  const [input, setInput] = useState(SAMPLE)
  const [result, setResult] = useState<Result>({ ok: false })

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      const line = input
        .split('\n')
        .map(item => item.trim())
        .filter(item => item && !item.startsWith('#'))
        .join(' ')
      if (!line) {
        setResult({ ok: false, error: '粘贴一行 OpenSSH 公钥，例如 ssh-ed25519 AAAA... comment' })
        return
      }
      if (/PRIVATE KEY/.test(input)) {
        setResult({ ok: false, error: '这是私钥内容，不是公钥。请只粘贴 .pub 文件里的那一行' })
        return
      }
      const parts = line.split(/\s+/)
      if (parts.length < 2) {
        setResult({ ok: false, error: '格式应为：类型 base64 [注释]' })
        return
      }
      const [type, b64, ...rest] = parts
      if (!/^(ssh-|ecdsa-|sk-)/.test(type)) {
        setResult({ ok: false, error: `无法识别的密钥类型：${type}` })
        return
      }
      let bytes: Uint8Array
      try {
        const binary = atob(b64.replace(/\s+/g, ''))
        bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
      } catch {
        setResult({ ok: false, error: 'base64 部分解码失败，可能复制不完整' })
        return
      }
      try {
        const copy = new Uint8Array(bytes).buffer
        const digest256 = new Uint8Array(await crypto.subtle.digest('SHA-256', copy))
        const digest1 = new Uint8Array(await crypto.subtle.digest('SHA-1', copy))
        let bits = 0
        const inner = readString(bytes, 0)
        if (inner.text.includes('rsa')) {
          const e = readString(bytes, inner.next)
          const n = readString(bytes, e.next)
          bits = bitLength(n.raw)
        } else if (inner.text.includes('ed25519')) {
          bits = 256
        } else if (inner.text.includes('nistp256') || inner.text.includes('ecdsa-sha2-nistp256')) {
          bits = 256
        } else if (inner.text.includes('nistp384')) {
          bits = 384
        } else if (inner.text.includes('nistp521')) {
          bits = 521
        }
        const md5Colon = (md5Hex(bytes).match(/.{2}/g) ?? []).join(':')
        if (cancelled) return
        setResult({
          ok: true,
          type: inner.text || type,
          comment: rest.join(' '),
          bits,
          sha256: `SHA256:${toBase64Url(digest256)}`,
          md5: md5Colon,
          sha1: Array.from(digest1)
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join(':'),
          blobBytes: bytes.length,
        })
      } catch (error) {
        if (!cancelled) setResult({ ok: false, error: error instanceof Error ? error.message : '解析失败' })
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [input])

  const summary = useMemo(() => {
    if (!result.ok) return ''
    return `${result.sha256}\n${result.md5 ? `MD5:${result.md5}` : ''}\n${result.type} ${result.bits} bit\n${result.comment || ''}`.trim()
  }, [result])

  return (
    <ToolLayout
      title="SSH 公钥指纹计算"
      description="把公钥算成 SHA256 / MD5 指纹，和服务器 ssh-keygen -lf 的输出直接对照"
    >
      <Panel title="公钥">
        <TextBox value={input} onChange={setInput} rows={4} placeholder="ssh-ed25519 AAAAC3Nz... user@host" />
        <div className="row" style={{ marginTop: 8 }}>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>
            填入示例
          </Button>
        </div>
      </Panel>

      <Panel
        title="指纹"
        action={result.ok ? <span className="chip chip-ok">解析成功</span> : <span className="chip">等待输入</span>}
      >
        {!result.ok ? (
          <div style={{ color: 'var(--danger)', fontSize: 13, lineHeight: 1.8 }}>{result.error}</div>
        ) : (
          <>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>密钥类型</th>
                  <td className="mono">{result.type}</td>
                  <th>位长</th>
                  <td>{result.bits} bit</td>
                </tr>
                <tr>
                  <th>注释</th>
                  <td colSpan={3}>{result.comment || '（无）'}</td>
                </tr>
                <tr>
                  <th>SHA256</th>
                  <td colSpan={3} className="mono" style={{ wordBreak: 'break-all' }}>{result.sha256}</td>
                </tr>
                <tr>
                  <th>MD5</th>
                  <td colSpan={3} className="mono" style={{ wordBreak: 'break-all' }}>MD5:{result.md5}</td>
                </tr>
                <tr>
                  <th>SHA1</th>
                  <td colSpan={3} className="mono" style={{ wordBreak: 'break-all' }}>{result.sha1}</td>
                </tr>
                <tr>
                  <th>Blob 长度</th>
                  <td colSpan={3}>{result.blobBytes} 字节</td>
                </tr>
              </tbody>
            </table>
            <ResultBox value={summary} rows={5} />
            <div className="row" style={{ marginTop: 8 }}>
              <Button
                onClick={async () => {
                  const ok = await copyText(result.sha256 ?? '')
                  toast(ok ? '已复制 SHA256 指纹' : '复制失败', ok ? 'success' : 'error')
                }}
              >
                复制 SHA256
              </Button>
            </div>
          </>
        )}
      </Panel>

      <Panel title="怎么用">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>本地算出的指纹要和服务器 `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` 的输出一致，否则可能遭遇中间人。</li>
          <li>SHA256 指纹是 OpenSSH 7.2 之后的默认格式，比 MD5 更安全，MD5 仅用于对照老系统。</li>
          <li>公钥里的 base64 是一段 SSH blob（含类型、参数、公钥点），指纹就是对它做哈希，不是对整行文本哈希。</li>
          <li>仅支持 OpenSSH 单行格式；`BEGIN PUBLIC KEY` 那种 PEM 格式（ssh-keygen -e -m PKCS8）请先转换。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
