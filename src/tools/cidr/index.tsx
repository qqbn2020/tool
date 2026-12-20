import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input } from '../../shared/components/Controls'
import styles from './cidr.module.css'

interface SubnetResult {
  ip: string
  prefix: number
  mask: string
  wildcard: string
  network: string
  broadcast: string
  first: string
  last: string
  total: number
  usable: number
  privateRange: boolean
  binary: { ip: string; mask: string; network: string }[]
}

function parseIp(value: string): number | null {
  const parts = value.trim().split('.')
  if (parts.length !== 4) return null
  let result = 0
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null
    const octet = Number(part)
    if (octet > 255) return null
    result = (result << 8) | octet
  }
  return result >>> 0
}

function toIp(value: number): string {
  return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join('.')
}

function toBinary(value: number): string[] {
  return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].map((octet) =>
    octet.toString(2).padStart(8, '0'),
  )
}

const PRIVATE_PREFIXES = ['10.', '192.168.', '127.']

function isPrivate(ip: string): boolean {
  if (PRIVATE_PREFIXES.some((prefix) => ip.startsWith(prefix))) return true
  const first = Number(ip.split('.')[0])
  const second = Number(ip.split('.')[1])
  if (first === 172 && second >= 16 && second <= 31) return true
  if (first === 169 && second === 254) return true
  return false
}

function compute(input: string): SubnetResult | { error: string } {
  const raw = input.trim()
  if (!raw) return { error: '请输入 IP 地址' }
  const [ipPart, prefixPart] = raw.split('/')
  const ipInt = parseIp(ipPart)
  if (ipInt === null) return { error: 'IP 地址格式不正确，应为 0-255 的四段数字' }
  const prefix = prefixPart === undefined ? 24 : Number(prefixPart)
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return { error: '掩码位数应在 0-32 之间' }

  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const network = (ipInt & mask) >>> 0
  const broadcast = (network | (~mask >>> 0)) >>> 0
  const total = Math.pow(2, 32 - prefix)
  const usable = prefix >= 31 ? total : Math.max(0, total - 2)
  const first = prefix >= 31 ? network : network + 1
  const last = prefix >= 31 ? broadcast : broadcast - 1

  const ipBinary = toBinary(ipInt)
  const maskBinary = toBinary(mask)
  const networkBinary = toBinary(network)

  return {
    ip: toIp(ipInt),
    prefix,
    mask: toIp(mask),
    wildcard: toIp(~mask >>> 0),
    network: toIp(network),
    broadcast: toIp(broadcast),
    first: toIp(first),
    last: toIp(last),
    total,
    usable,
    privateRange: isPrivate(toIp(ipInt)),
    binary: [
      { ip: ipBinary.join('.'), mask: maskBinary.join('.'), network: networkBinary.join('.') },
    ],
  }
}

const PRESETS = ['192.168.1.10/24', '10.0.0.5/8', '172.16.32.10/20', '203.0.113.7/28', '0.0.0.0/0']

export default function CidrTool() {
  const [input, setInput] = useState('192.168.1.10/24')

  const result = useMemo(() => compute(input), [input])
  const ok = !('error' in result)

  return (
    <ToolLayout
      title="IP / 子网计算"
      description="IPv4 网段速算：网络地址、广播地址、掩码、可用主机范围与数量，排障和配安全组时很省事"
    >
      <Panel
        title="IP 地址"
        action={
          <Button variant="ghost" onClick={() => setInput('192.168.1.10/24')}>
            复位
          </Button>
        }
      >
        <Input value={input} onChange={setInput} placeholder="192.168.1.10/24" ariaLabel="IP 地址与掩码" />
        <div className={styles.presets}>
          {PRESETS.map((preset) => (
            <button key={preset} type="button" className="chip" onClick={() => setInput(preset)}>
              {preset}
            </button>
          ))}
        </div>
        {!ok && <div className={styles.error}>✗ {(result as { error: string }).error}</div>}
      </Panel>

      {ok && (
        <>
          <div className={styles.cards}>
            <div className={styles.card}>
              <span className={styles.cardLabel}>网络地址</span>
              <span className={styles.cardValue}>{result.network}</span>
              <span className={styles.cardSub}>/{result.prefix}</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>广播地址</span>
              <span className={styles.cardValue}>{result.broadcast}</span>
              <span className={styles.cardSub}>本网段最后一个地址</span>
            </div>
            <div className={styles.card}>
              <span className={styles.cardLabel}>可用主机数</span>
              <span className={styles.cardValue}>{result.usable}</span>
              <span className={styles.cardSub}>总地址 {result.total} 个</span>
            </div>
          </div>

          <Panel title="掩码与范围" action={<span className={`chip ${result.privateRange ? 'chip-ok' : ''}`}>{result.privateRange ? '私有地址' : '公网地址'}</span>}>
            <div className={styles.tableWrap}>
              <table className="data-table">
                <tbody>
                  <tr>
                    <th style={{ width: 160 }}>子网掩码</th>
                    <td className="mono">{result.mask}（{result.prefix} 位）</td>
                  </tr>
                  <tr>
                    <th>反掩码 / 通配符</th>
                    <td className="mono">{result.wildcard}</td>
                  </tr>
                  <tr>
                    <th>可用地址范围</th>
                    <td className="mono">
                      {result.first} - {result.last}
                    </td>
                  </tr>
                  <tr>
                    <th>输入地址</th>
                    <td className="mono">{result.ip}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="二进制对照">
            <div className={styles.tableWrap}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 90 }}>项目</th>
                    <th>二进制（按位）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>IP</td>
                    <td className="mono">{result.binary[0].ip}</td>
                  </tr>
                  <tr>
                    <td>掩码</td>
                    <td className="mono">{result.binary[0].mask}</td>
                  </tr>
                  <tr>
                    <td>网络</td>
                    <td className="mono">{result.binary[0].network}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className={styles.note}>网络位为左边连续的 1，主机位为右边连续的 0；IP 与掩码按位与即可得到网络地址。</p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
