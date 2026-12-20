import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type InputMode = 'text' | 'hex'

const toHex = (value: number, width: number): string => value.toString(16).toUpperCase().padStart(width, '0')
const hex32 = (value: number): string => (value >>> 0).toString(16).toUpperCase().padStart(8, '0')

function parseHex(text: string): number[] {
  const cleaned = text.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '')
  if (cleaned.length % 2 !== 0) throw new Error('十六进制位数需为偶数')
  const bytes: number[] = []
  for (let index = 0; index < cleaned.length; index += 2) bytes.push(parseInt(cleaned.slice(index, index + 2), 16))
  return bytes
}

function crc8(bytes: number[]): number {
  let crc = 0
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff
  }
  return crc & 0xff
}

function crc16Ccitt(bytes: number[]): number {
  let crc = 0xffff
  for (const byte of bytes) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc & 0xffff
}

function crc16Arc(bytes: number[]): number {
  let crc = 0x0000
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x0001 ? (crc >>> 1) ^ 0xa001 : crc >>> 1
  }
  return crc & 0xffff
}

function crc32(bytes: number[]): number {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return (crc ^ 0xffffffff) >>> 0
}

function adler32(bytes: number[]): number {
  let a = 1
  let b = 0
  for (const byte of bytes) {
    a = (a + byte) % 65521
    b = (b + a) % 65521
  }
  return ((b << 16) | a) >>> 0
}

function fletcher16(bytes: number[]): number {
  let sum1 = 0
  let sum2 = 0
  for (const byte of bytes) {
    sum1 = (sum1 + byte) % 255
    sum2 = (sum2 + sum1) % 255
  }
  return ((sum2 << 8) | sum1) & 0xffff
}

export default function CrcTool() {
  const [mode, setMode] = useState<InputMode>('text')
  const [raw, setRaw] = useState('Hello ToolHub')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const bytes = mode === 'text' ? Array.from(new TextEncoder().encode(raw)) : parseHex(raw)
      if (bytes.length === 0) return { error: '输入为空', rows: [] as [string, string][], bytes: [] as number[] }
      const rows: [string, string][] = [
        ['CRC-8（poly 0x07, init 0x00）', `0x${toHex(crc8(bytes), 2)}`],
        ['CRC-16/ARC（poly 0xA001 反射，init 0x0000）', `0x${toHex(crc16Arc(bytes), 4)}`],
        ['CRC-16/CCITT-FALSE（poly 0x1021, init 0xFFFF）', `0x${toHex(crc16Ccitt(bytes), 4)}`],
        ['CRC-32（IEEE 802.3）', `0x${hex32(crc32(bytes))}`],
        ['Adler-32（zlib）', `0x${hex32(adler32(bytes))}`],
        ['Fletcher-16', `0x${toHex(fletcher16(bytes), 4)}`],
        ['简单字节和 mod 256', `0x${toHex(bytes.reduce((acc, byte) => (acc + byte) % 256, 0), 2)}`],
        ['字节长度', `${bytes.length} 字节`],
      ]
      return { error: '', rows, bytes }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '输入无法解析', rows: [] as [string, string][], bytes: [] as number[] }
    }
  }, [raw, mode])

  const plain = result.rows.map(([label, cell]) => `${label}: ${cell}`).join('\n')

  return (
    <ToolLayout title="校验和与 CRC" description="文本或十六进制字节流，一次算出 CRC-8/16/32、Adler-32 与 Fletcher-16">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'text', label: '文本（UTF-8）' },
              { value: 'hex', label: '十六进制字节' },
            ]}
          />
        }
      >
        <TextBox
          value={raw}
          onChange={setRaw}
          rows={4}
          placeholder={mode === 'text' ? '任意文本' : '例如 48 65 6C 6C 6F 或 48656C6C6F'}
        />
        <div className="row" style={{ marginTop: 12, gap: 10 }}>
          <Button variant="ghost" onClick={() => copyText(plain).then((ok) => toast(ok ? '结果已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
          <span className="faint" style={{ fontSize: 12.5, alignSelf: 'center' }}>
            CRC 只能校验不能纠错，也不是加密；与不同初值/异或输出组合的结果会不同，比对时务必确认参数一致
          </span>
        </div>
      </Panel>

      <Panel title="结果">
        {result.error ? (
          <p className="faint">{result.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {result.rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 340 }}>{label}</td>
                  <td className="mono">{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </ToolLayout>
  )
}
