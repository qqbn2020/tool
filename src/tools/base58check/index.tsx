import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'

const decodeBase58 = (input: string): Uint8Array | null => {
  let zeros = 0
  while (zeros < input.length && input[zeros] === '1') zeros += 1
  let value = 0n
  for (const char of input) {
    const index = ALPHABET.indexOf(char)
    if (index < 0) return null
    value = value * 58n + BigInt(index)
  }
  const bytes: number[] = []
  while (value > 0n) {
    bytes.unshift(Number(value & 0xffn))
    value >>= 8n
  }
  return new Uint8Array([...new Array(zeros).fill(0), ...bytes])
}

const toHex = (bytes: Uint8Array) => [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')

const VERSIONS: Record<string, string> = {
  '00': 'P2PKH 主网地址（1…）',
  '05': 'P2SH 主网地址（3…）',
  '6f': 'P2PKH 测试网地址（m/n…）',
  'c4': 'P2SH 测试网地址（2…）',
  '80': 'WIF 私钥（主网）',
  'ef': 'WIF 私钥（测试网）',
  '049d7cb2': 'xpub（BIP32 公钥）',
  '0488ade4': 'xprv（BIP32 私钥）',
}

export default function Base58CheckTool() {
  const [input, setInput] = useState('1BoatSLRHtKNngkdXEeobR76b53LETtpyT')
  const [checksum, setChecksum] = useState<string>('')

  const decoded = useMemo(() => {
    const clean = input.trim()
    if (!clean) return { error: '请输入 Base58Check 字符串', bytes: null as Uint8Array | null }
    if (/[0OIl]/.test(clean)) return { error: 'Base58 字母表不含 0、O、I、l，请检查是否抄错', bytes: null }
    const bytes = decodeBase58(clean)
    if (!bytes) return { error: '包含非法字符', bytes: null }
    if (bytes.length < 5) return { error: `解码后只有 ${bytes.length} 字节，至少需要 5 字节（版本 + 负载 + 4 字节校验）`, bytes: null }
    return { error: '', bytes }
  }, [input])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (decoded.error || !decoded.bytes) {
        setChecksum('')
        return
      }
      const bytes = decoded.bytes
      const payload = bytes.slice(0, bytes.length - 4)
      const expected = toHex(bytes.slice(bytes.length - 4))
      const first = await crypto.subtle.digest('SHA-256', payload)
      const second = await crypto.subtle.digest('SHA-256', first)
      if (cancelled) return
      const actual = toHex(new Uint8Array(second).slice(0, 4))
      setChecksum(`${actual === expected ? '✓ 校验通过' : '✗ 校验失败'}　期望 ${expected} / 实算 ${actual}`)
    }
    run()
    return () => {
      cancelled = true
    }
  }, [decoded])

  const info = useMemo(() => {
    if (decoded.error || !decoded.bytes) return null
    const bytes = decoded.bytes
    const payload = bytes.slice(0, bytes.length - 4)
    const versionHex = toHex(payload.slice(0, payload.length - 20 >= 0 && payload.length >= 21 ? 1 : Math.max(1, payload.length - 20)))
    const candidates = Object.keys(VERSIONS).filter((key) => toHex(payload).startsWith(key)).sort((a, b) => b.length - a.length)
    const version = candidates[0] ?? versionHex
    const hash160 = payload.slice(payload.length - 20)
    return {
      total: bytes.length,
      version,
      versionName: VERSIONS[version] ?? '未知版本（可能是其他链或自定义前缀）',
      payloadHex: toHex(payload),
      hash160: payload.length >= 20 ? toHex(hash160) : '（负载不足 20 字节）',
      checksumHex: toHex(bytes.slice(bytes.length - 4)),
      payloadBytes: payload.length,
    }
  }, [decoded])

  return (
    <ToolLayout title="Base58Check 校验" description="比特币地址的真伪只靠最后 4 字节校验和：改错一个字符，双 SHA-256 立即对不上">
      <Panel title="输入">
        <Field label="Base58Check 字符串" hint="地址、WIF 私钥、xpub 都是这个格式">
          <Input value={input} onChange={setInput} ariaLabel="Base58Check" style={{ minWidth: 420 }} />
        </Field>
      </Panel>

      <Panel title="校验">
        {decoded.error ? (
          <p style={{ color: 'var(--danger)' }}>{decoded.error}</p>
        ) : (
          <>
            <div className="chip" style={{ marginBottom: 12, color: checksum.startsWith('✓') ? 'var(--success)' : 'var(--danger)' }}>
              {checksum || '计算中…'}
            </div>
            {info && (
              <table className="data-table">
                <tbody>
                  <tr><td style={{ width: 200 }}>总字节数</td><td className="mono">{info.total}（版本 + {info.payloadBytes - 1} 字节负载 + 4 字节校验）</td></tr>
                  <tr><td>版本字节</td><td className="mono">{info.version}　{info.versionName}</td></tr>
                  <tr><td>负载（含版本）</td><td className="mono" style={{ wordBreak: 'break-all' }}>{info.payloadHex}</td></tr>
                  <tr><td>Hash160（末 20 字节）</td><td className="mono" style={{ wordBreak: 'break-all' }}>{info.hash160}</td></tr>
                  <tr><td>校验和</td><td className="mono">{info.checksumHex}</td></tr>
                </tbody>
              </table>
            )}
          </>
        )}
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          算法：payload = 版本 + 负载；checksum = SHA-256(SHA-256(payload)) 的前 4 字节。本工具只做校验与拆解，不涉及私钥安全存储。
        </p>
      </Panel>

      <Panel title="原始字节">
        <ResultBox value={decoded.bytes ? toHex(decoded.bytes) : '—'} rows={3} />
      </Panel>
    </ToolLayout>
  )
}
