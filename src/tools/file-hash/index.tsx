import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index++) {
    let crc = index
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
    }
    table[index] = crc >>> 0
  }
  return table
})()

const crc32 = (bytes: Uint8Array): string => {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0')
}

const toHex = (buffer: ArrayBuffer): string => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')

const sizeText = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

interface Hashes {
  sha1: string
  sha256: string
  sha512: string
  crc: string
  name: string
  size: number
  type: string
}

export default function FileHashTool() {
  const [hashes, setHashes] = useState<Hashes | null>(null)
  const [busy, setBusy] = useState(false)
  const [expect, setExpect] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const buffer = await file.arrayBuffer()
      const bytes = new Uint8Array(buffer)
      const [sha1, sha256, sha512] = await Promise.all([
        crypto.subtle.digest('SHA-1', buffer),
        crypto.subtle.digest('SHA-256', buffer),
        crypto.subtle.digest('SHA-512', buffer),
      ])
      setHashes({
        sha1: toHex(sha1),
        sha256: toHex(sha256),
        sha512: toHex(sha512),
        crc: crc32(bytes),
        name: file.name,
        size: buffer.byteLength,
        type: file.type || '未知类型',
      })
    } catch {
      setError('读取失败：文件可能过大或被浏览器拒绝')
    } finally {
      setBusy(false)
    }
  }

  const match = useMemo(() => {
    if (!hashes || !expect.trim()) return null
    const target = expect.trim().toLowerCase().replace(/\s/g, '')
    const map: Record<string, string> = {
      'sha-1': hashes.sha1,
      'sha-256': hashes.sha256,
      'sha-512': hashes.sha512,
      crc32: hashes.crc,
    }
    return Object.entries(map).find(([, value]) => value.toLowerCase() === target)?.[0] ?? '不匹配'
  }, [hashes, expect])

  return (
    <ToolLayout title="文件哈希校验" description="全部在本地算（Web Crypto + 自写 CRC32），文件不会离开这台电脑">
      <Panel title="选择文件">
        <input
          ref={inputRef}
          type="file"
          style={{ display: 'none' }}
          onChange={(event) => {
            void handleFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <div className="row" style={{ gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button onClick={() => inputRef.current?.click()} disabled={busy}>{busy ? '计算中…' : '选择文件'}</Button>
          <span className="faint">大文件会一次性读进内存，几百 MB 以内比较稳</span>
        </div>
        {error && <p className="faint" style={{ marginTop: 10, color: 'var(--danger)' }}>{error}</p>}
      </Panel>

      {hashes && (
        <Panel
          title="结果"
          action={
            <Button
              variant="ghost"
              onClick={() => copyText(`sha256  ${hashes.sha256}\n${hashes.name}`).then((ok) => toast(ok ? '已复制 sha256sum 格式' : '复制失败', ok ? 'success' : 'error'))}
            >
              复制为 sha256sum 行
            </Button>
          }
        >
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 150 }}>文件</td>
                <td className="mono" style={{ wordBreak: 'break-all' }}>{hashes.name}</td>
              </tr>
              <tr>
                <td>大小 / 类型</td>
                <td className="mono">{sizeText(hashes.size)}（{hashes.size.toLocaleString('en-US')} 字节） · {hashes.type}</td>
              </tr>
              {[
                ['SHA-1', hashes.sha1],
                ['SHA-256', hashes.sha256],
                ['SHA-512', hashes.sha512],
                ['CRC32', hashes.crc],
              ].map(([name, value]) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td>
                    <span className="mono" style={{ wordBreak: 'break-all', fontSize: 12.5 }}>{value}</span>
                    <Button variant="ghost" style={{ marginLeft: 8 }} onClick={() => copyText(value).then((ok) => toast(ok ? `已复制 ${name}` : '复制失败', ok ? 'success' : 'error'))}>复制</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel title="比对校验值">
        <Input value={expect} onChange={setExpect} placeholder="粘贴厂商给的 sha256 或 md5…" ariaLabel="期望校验值" />
        <p className="faint" style={{ marginTop: 10 }}>
          {match === null ? '粘贴校验值后自动比对（大小写、空格不敏感）' : match === '不匹配' ? '不匹配：文件可能不完整或被篡改' : `匹配 ${match}`}
        </p>
        <p className="faint" style={{ marginTop: 8 }}>
          本工具不提供 MD5——Web Crypto 已移除 MD5，自行实现容易出错；需要 MD5 请用系统命令
          {' '}<code className="mono">certutil -hashfile 文件 MD5</code>（Windows）或 <code className="mono">md5sum 文件</code>。
        </p>
      </Panel>
    </ToolLayout>
  )
}
