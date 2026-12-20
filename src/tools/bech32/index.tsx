import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l'

const polymod = (values: number[]): number => {
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3]
  let chk = 1
  values.forEach((value) => {
    const top = chk >> 25
    chk = ((chk & 0x1ffffff) << 5) ^ value
    for (let i = 0; i < 5; i += 1) {
      if ((top >> i) & 1) chk ^= GEN[i]
    }
  })
  return chk
}

const hrpExpand = (hrp: string) =>
  [...hrp].map((char) => char.charCodeAt(0) >> 5).concat([0], [...hrp].map((char) => char.charCodeAt(0) & 31))

const convertBits = (data: number[], from: number, to: number): number[] | null => {
  let acc = 0
  let bits = 0
  const out: number[] = []
  for (const value of data) {
    if (value < 0 || value >> from !== 0) return null
    acc = (acc << from) | value
    bits += from
    while (bits >= to) {
      bits -= to
      out.push((acc >> bits) & ((1 << to) - 1))
    }
  }
  if (bits > 0) out.push((acc << (to - bits)) & ((1 << to) - 1))
  return out
}

const toHex = (bytes: number[]) => bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')

const HRPS: Record<string, string> = {
  bc: '比特币主网',
  tb: '比特币测试网',
  bcr: 'BCR 注册表',
  bcrt: '比特币 regtest',
  ltc: '莱特币',
  cosmos: 'Cosmos',
  cosmosvaloper: 'Cosmos 验证人',
}

export default function Bech32Tool() {
  const [input, setInput] = useState('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4')

  const out = useMemo(() => {
    const raw = input.trim()
    if (!raw) return { error: '请输入 bech32 地址', lines: [] as { label: string; value: string }[], text: '' }
    if (raw !== raw.toLowerCase() && raw !== raw.toUpperCase()) {
      return { error: '大小写混用，Bech32 只允许全小写或全大写', lines: [], text: '' }
    }
    const lower = raw.toLowerCase()
    const separator = lower.lastIndexOf('1')
    if (separator < 1 || separator + 7 > lower.length) return { error: '找不到分隔符「1」或数据部分过短', lines: [], text: '' }
    const hrp = lower.slice(0, separator)
    const dataPart = lower.slice(separator + 1)
    const data: number[] = []
    for (const char of dataPart) {
      const index = CHARSET.indexOf(char)
      if (index < 0) return { error: `数据部分含非法字符「${char}」`, lines: [], text: '' }
      data.push(index)
    }
    const check = polymod([...hrpExpand(hrp), ...data])
    const variant = check === 1 ? 'bech32' : check === 0x2bc830a3 ? 'bech32m' : '无效'
    const payload = data.slice(0, data.length - 6)
    const lines = [
      { label: 'HRP（前缀）', value: `${hrp}　${HRPS[hrp] ?? '未知前缀'}` },
      { label: '校验和类型', value: variant },
      { label: '数据字（5 bit）', value: `${payload.length} 个` },
    ]
    let witness = '—'
    if (payload.length > 0) {
      const version = payload[0]
      const program = convertBits(payload.slice(1), 5, 8)
      if (program) {
        const expected = version === 0 ? 'bech32' : 'bech32m'
        lines.push({ label: '见证版本', value: String(version) })
        lines.push({ label: '程序长度', value: `${program.length} 字节` })
        lines.push({ label: '程序（hex）', value: toHex(program) })
        lines.push({ label: '版本与编码匹配', value: expected === variant ? `✓ v${version} 应为 ${expected}` : `✗ v${version} 应为 ${expected}，实际是 ${variant}` })
        witness = `v${version}:${toHex(program)}`
      }
    }
    const text = [`地址　${lower}`, ...lines.map((line) => `${line.label}：${line.value}`), '', `脚本公钥式表示：${witness === '—' ? '（不适用）' : witness}`].join('\n')
    return { error: '', lines, text }
  }, [input])

  return (
    <ToolLayout title="Bech32 地址解码" description="bc1 开头的地址用 bech32 校验；v0 用 bech32 原版，v1 起（Taproot）必须用 bech32m，串了就不合法">
      <Panel title="地址">
        <Field label="Bech32 / Bech32m" hint="例：bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4">
          <Input value={input} onChange={setInput} ariaLabel="bech32 地址" style={{ minWidth: 460 }} />
        </Field>
      </Panel>

      <Panel title="解析">
        {out.error ? (
          <p style={{ color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {out.lines.map((line) => (
                <tr key={line.label}>
                  <td style={{ width: 200 }}>{line.label}</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{line.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="纯文本">
        <ResultBox value={out.text || '—'} rows={10} />
      </Panel>

      <Panel title="分隔符与字母表">
        <p className="faint" style={{ fontSize: 13, lineHeight: 1.9, margin: 0 }}>
          Bech32 由「HRP + 1 + 数据」组成，数据部分使用 32 字符表去掉 <span className="mono">1 b i o</span> 后的 28 个字符加 <span className="mono">1</span>：
          <span className="mono"> qpzry9x8gf2tvdw0s3jn54khce6mua7l</span>。校验和长 6 个字符，bech32 常量为 1，bech32m 为 0x2bc830a3。
        </p>
      </Panel>
    </ToolLayout>
  )
}
