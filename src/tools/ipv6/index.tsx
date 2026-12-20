import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const expand = (address: string): number[] => {
  let text = address.trim().toLowerCase()
  const v4 = text.match(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (v4) {
    const octets = [Number(v4[1]), Number(v4[2]), Number(v4[3]), Number(v4[4])]
    if (octets.some((value) => value > 255)) throw new Error('内嵌 IPv4 段超出 0–255')
    text = text.replace(/(\d+\.\d+\.\d+\.\d+)$/, `${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`)
  }
  const sides = text.split('::')
  if (sides.length > 2) throw new Error('只能出现一处 ::')
  const left = sides[0] ? sides[0].split(':') : []
  const right = sides.length === 2 ? (sides[1] ? sides[1].split(':') : []) : []
  const missing = 8 - left.length - right.length
  if (sides.length === 1 && missing !== 0) throw new Error(`组数不对：需要 8 组，当前 ${left.length} 组`)
  if (missing < 0) throw new Error('组数超过 8 组')
  const groups = [...left, ...new Array(sides.length === 2 ? missing : 0).fill('0'), ...right]
  return groups.map((group) => {
    if (!/^[0-9a-f]{1,4}$/.test(group)) throw new Error(`非法分组「${group}」`)
    return parseInt(group, 16)
  })
}

const compress = (groups: number[]): string => {
  const hex = groups.map((value) => value.toString(16))
  let bestStart = -1
  let bestLength = 0
  let start = -1
  for (let index = 0; index <= groups.length; index++) {
    if (index < groups.length && groups[index] === 0) {
      if (start === -1) start = index
    } else if (start !== -1) {
      const length = index - start
      if (length > bestLength) {
        bestStart = start
        bestLength = length
      }
      start = -1
    }
  }
  if (bestLength < 2) return hex.join(':')
  return `${hex.slice(0, bestStart).join(':')}::${hex.slice(bestStart + bestLength).join(':')}`
}

const classify = (groups: number[]): string => {
  const first = groups[0]
  const allZero = groups.every((value) => value === 0)
  if (allZero) return '未指定地址（::）'
  const isLoopback = groups.slice(0, 7).every((value) => value === 0) && groups[7] === 1
  if (isLoopback) return '环回地址（::1）'
  if ((first & 0xff00) === 0xff00) return '组播地址（Multicast, ff00::/8）'
  if ((first & 0xffc0) === 0xfe80) return '链路本地（Link-Local, fe80::/10）'
  if ((first & 0xfe00) === 0xfc00) return '唯一本地地址（ULA, fc00::/7）'
  if (first === 0x2001 && groups[1] === 0x0db8) return '文档示例地址（2001:db8::/32）'
  if ((first & 0xe000) === 0x2000) return '全球单播（Global Unicast, 2000::/3）'
  if ((first & 0xff00) === 0x2000) return '已分配用途（2000::/16 段内）'
  return '其他 / 保留段'
}

export default function Ipv6Tool() {
  const [raw, setRaw] = useState('2001:db8:85a3::8a2e:370:7334/48')

  const out = useMemo(() => {
    const [addressPart, prefixPart] = raw.trim().split('/')
    try {
      const groups = expand(addressPart)
      const prefix = prefixPart === undefined ? 64 : Number(prefixPart)
      if (!Number.isInteger(prefix) || prefix < 0 || prefix > 128) throw new Error('前缀长度要在 0–128 之间')
      const network = groups.map((value, index) => {
        const bitsLeft = prefix - index * 16
        if (bitsLeft >= 16) return value
        if (bitsLeft <= 0) return 0
        const mask = (0xffff << (16 - bitsLeft)) & 0xffff
        return value & mask
      })
      const hostBits = 128 - prefix
      const nibbles = groups.map((value) => value.toString(16).padStart(4, '0')).join('')
      const reverse = nibbles.split('').reverse().join('.')
      return {
        error: '',
        expanded: groups.map((value) => value.toString(16).padStart(4, '0')).join(':'),
        compressed: compress(groups),
        network: `${compress(network)}/${prefix}`,
        networkFull: network.map((value) => value.toString(16).padStart(4, '0')).join(':'),
        type: classify(groups),
        prefix,
        hostBits,
        hosts: hostBits >= 64 ? `2^${hostBits}（约 1.8×10^${Math.round(hostBits * 0.30103)}）` : `2^${hostBits} = ${(2 ** hostBits).toLocaleString('en-US')}`,
        reverse: `${reverse}.ip6.arpa`,
        binaryPrefix: Array.from({ length: 8 }, (_, index) => groups[index].toString(2).padStart(16, '0')).join(' '),
      }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '地址解析失败' }
    }
  }, [raw])

  return (
    <ToolLayout title="IPv6 地址解析" description=":: 到底省了几个 0、前缀怎么切、是不是链路本地——一次看全">
      <Panel title="地址">
        <Field label="IPv6 地址（可带 /前缀）" hint="支持 :: 缩写与内嵌 IPv4">
          <Input value={raw} onChange={setRaw} placeholder="2001:db8::1/64" ariaLabel="IPv6 地址" />
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 170 }}>完整展开</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{out.expanded}</td>
                </tr>
                <tr>
                  <td>规范压缩</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{out.compressed}</td>
                </tr>
                <tr>
                  <td>网络地址</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{out.network}</td>
                </tr>
                <tr>
                  <td>地址类型</td>
                  <td>{out.type}</td>
                </tr>
                <tr>
                  <td>前缀 / 主机位</td>
                  <td className="mono">/{out.prefix} · 主机 {out.hostBits} 位</td>
                </tr>
                <tr>
                  <td>可用地址数</td>
                  <td className="mono">{out.hosts}</td>
                </tr>
                <tr>
                  <td>反向解析域名</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{out.reverse}</td>
                </tr>
                <tr>
                  <td>二进制（按组）</td>
                  <td className="mono faint" style={{ wordBreak: 'break-all', fontSize: 11.5 }}>{out.binaryPrefix}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="几个容易踩的点">
            <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
              一个地址里 <code className="mono">::</code> 只能出现一次，否则无法确定补几个 0；家宽常见的 <code className="mono">/64</code> 是 SLAAC 的硬要求，
              拆成 <code className="mono">/72</code> 会让无状态自动配置失效；<code className="mono">fe80::</code> 开头的链路本地地址带 zone id（如 %eth0）才有意义，不能跨网段路由。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
