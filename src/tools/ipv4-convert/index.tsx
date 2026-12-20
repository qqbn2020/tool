import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const ranges: { name: string; start: string; end: string; note: string }[] = [
  { name: '私有 A 类', start: '10.0.0.0', end: '10.255.255.255', note: 'RFC 1918，内网随便用' },
  { name: '私有 B 类', start: '172.16.0.0', end: '172.31.255.255', note: 'RFC 1918' },
  { name: '私有 C 类', start: '192.168.0.0', end: '192.168.255.255', note: 'RFC 1918，家用路由器默认' },
  { name: '运营商级 NAT', start: '100.64.0.0', end: '100.127.255.255', note: 'RFC 6598，不要把内网服务器放这里' },
  { name: '回环', start: '127.0.0.0', end: '127.255.255.255', note: '本机，通常只有 127.0.0.1' },
  { name: '链路本地', start: '169.254.0.0', end: '169.254.255.255', note: 'DHCP 失败时自动配置' },
  { name: '组播', start: '224.0.0.0', end: '239.255.255.255', note: 'D 类，一对一之外的组播' },
  { name: '保留 / 广播', start: '240.0.0.0', end: '255.255.255.255', note: 'E 类与研究用途' },
  { name: '文档示例', start: '192.0.2.0', end: '192.0.2.255', note: 'RFC 5737，写文档用' },
]

const toInt = (ip: string): number => ip.split('.').reduce((sum, part) => sum * 256 + Number(part), 0)

const toIp = (value: number): string => [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join('.')

const parse = (raw: string): number => {
  const text = raw.trim()
  if (!text) throw new Error('请输入地址或数字')
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) {
    const parts = text.split('.').map(Number)
    if (parts.some((part) => part > 255)) throw new Error('点分十进制每段要在 0–255 之间')
    return toInt(text)
  }
  if (/^0x[0-9a-f]+$/i.test(text)) {
    const value = Number.parseInt(text.slice(2), 16)
    if (value > 0xffffffff) throw new Error('十六进制值超过 32 位')
    return value
  }
  if (/^\d+$/.test(text)) {
    const value = Number(text)
    if (value > 0xffffffff) throw new Error('整数超过 4294967295')
    return value
  }
  throw new Error('认不出来：支持 192.168.1.1、3232235777、0xC0A80101 三种写法')
}

export default function Ipv4ConvertTool() {
  const [raw, setRaw] = useState('192.168.1.1')

  const out = useMemo(() => {
    try {
      const value = parse(raw)
      const ip = toIp(value)
      const octets = ip.split('.').map(Number)
      const matched = ranges.find((range) => value >= toInt(range.start) && value <= toInt(range.end))
      const isPublic = !matched || matched.name === '文档示例'
      return {
        error: '',
        ip,
        value,
        hex: `0x${value.toString(16).toUpperCase().padStart(8, '0')}`,
        binary: octets.map((octet) => octet.toString(2).padStart(8, '0')).join('.'),
        octal: octets.map((octet) => octet.toString(8)).join('.'),
        className: octets[0] < 128 ? 'A 类（首位 0）' : octets[0] < 192 ? 'B 类（首位 10）' : octets[0] < 224 ? 'C 类（首位 110）' : octets[0] < 240 ? 'D 类（组播）' : 'E 类（保留）',
        scope: matched ? `${matched.name}　${matched.note}` : '公网地址（不在保留段内）',
        public: isPublic,
      }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [raw])

  return (
    <ToolLayout title="IPv4 格式转换" description="数据库里存成 bigint、看日志里是 0xC0A80101、配置里写点分——回头对一下就知道是不是同一台机器">
      <Panel title="输入">
        <Field label="IPv4 / 整数 / 十六进制" hint="例：192.168.1.1、3232235777、0xC0A80101">
          <Input value={raw} onChange={setRaw} placeholder="192.168.1.1" ariaLabel="IPv4 输入" />
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="结果">
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 160 }}>点分十进制</td>
                <td className="mono" style={{ fontSize: 15 }}>{out.ip}</td>
              </tr>
              <tr>
                <td>十进制整数</td>
                <td className="mono" style={{ fontSize: 15 }}>{out.value}</td>
              </tr>
              <tr>
                <td>十六进制</td>
                <td className="mono">{out.hex}</td>
              </tr>
              <tr>
                <td>二进制</td>
                <td className="mono" style={{ wordBreak: 'break-all' }}>{out.binary}</td>
              </tr>
              <tr>
                <td>八进制</td>
                <td className="mono">{out.octal}</td>
              </tr>
              <tr>
                <td>地址类别</td>
                <td>{out.className}</td>
              </tr>
              <tr>
                <td>地址性质</td>
                <td style={{ color: out.public ? 'var(--success)' : 'var(--warning)' }}>{out.scope}</td>
              </tr>
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            整数换算就是 <code className="mono">a×2²⁴ + b×2¹⁶ + c×2⁸ + d</code>；MySQL 用 <code className="mono">INET_ATON()</code> / <code className="mono">INET_NTOA()</code>，PHP 用 <code className="mono">ip2long()</code>。
            注意 PHP 的 <code className="mono">ip2long()</code> 在 32 位环境下会溢出成负数，需要 <code className="mono">sprintf('%u', ...)</code> 兜一下。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
