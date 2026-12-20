import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

const bits = (byte: number) => byte.toString(2).padStart(8, '0')
const hex = (byte: number) => byte.toString(16).toUpperCase().padStart(2, '0')

const reverseBits = (byte: number) => {
  let out = 0
  for (let i = 0; i < 8; i++) out |= ((byte >> i) & 1) << (7 - i)
  return out
}

const popcount = (byte: number) => {
  let count = 0
  let value = byte
  while (value) {
    count += value & 1
    value >>= 1
  }
  return count
}

export default function BitViewTool() {
  const [mode, setMode] = useState<'text' | 'hex'>('text')
  const [input, setInput] = useState('Hi ToolHub')
  const [limit, setLimit] = useState('32')

  const bytes = useMemo(() => {
    const max = Math.max(1, Math.min(4096, Number(limit) || 32))
    if (mode === 'text') return [...new TextEncoder().encode(input)].slice(0, max)
    const list = input
      .replace(/0x/gi, '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(token => parseInt(token, 16))
      .filter(value => Number.isFinite(value) && value >= 0 && value <= 255)
    return list.slice(0, max)
  }, [mode, input, limit])

  const summary = useMemo(() => {
    const total = bytes.reduce((sum, byte) => sum + popcount(byte), 0)
    const reversed = bytes.map(reverseBits)
    return {
      total,
      zeroBytes: bytes.filter(byte => byte === 0).length,
      reversedHex: reversed.map(hex).join(' '),
      invertedHex: bytes.map(byte => hex(~byte & 0xff)).join(' '),
      binStream: bytes.map(bits).join(' '),
      reversedBin: reversed.map(bits).join(' '),
    }
  }, [bytes])

  return (
    <ToolLayout
      title="字节与二进制位视图"
      description="逐字节看二进制、十六进制与字符，顺带算置位个数、位反转与取反结果"
    >
      <Panel title="输入">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'text', label: '文本' },
            { value: 'hex', label: '十六进制字节' },
          ]}
        />
        <div style={{ marginTop: 10 }}>
          <Field label={mode === 'text' ? '文本（按 UTF-8 编码）' : '十六进制字节（空格分隔）'}>
            <TextBox value={input} onChange={setInput} rows={3} placeholder={mode === 'hex' ? '48 69 20 54' : 'Hi ToolHub'} />
          </Field>
        </div>
        <Field label="最多显示字节数">
          <Input value={limit} onChange={setLimit} type="number" min={1} max={4096} step={8} />
        </Field>
      </Panel>

      <Panel
        title="逐字节"
        action={
          <span className="chip">
            {bytes.length} 字节 · {summary.total} 位为 1
          </span>
        }
      >
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>十六进制</th>
              <th>十进制</th>
              <th>二进制（MSB→LSB）</th>
              <th>置位数</th>
              <th>字符</th>
              <th>位反转</th>
            </tr>
          </thead>
          <tbody>
            {bytes.map((byte, index) => (
              <tr key={index}>
                <td className="faint">{index}</td>
                <td className="mono">{hex(byte)}</td>
                <td className="mono">{byte}</td>
                <td className="mono" style={{ letterSpacing: 1 }}>
                  {bits(byte)}
                </td>
                <td className="mono">{popcount(byte)}</td>
                <td className="mono">{byte >= 32 && byte < 127 ? String.fromCharCode(byte) : '·'}</td>
                <td className="mono faint">{bits(reverseBits(byte))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {summary.zeroBytes > 0 && (
          <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
            含 {summary.zeroBytes} 个 0x00 字节，常见于 UTF-16 文本或二进制文件。
          </div>
        )}
      </Panel>

      <Panel title="整体结果">
        <Field label="二进制流">
          <ResultBox value={summary.binStream} rows={4} />
        </Field>
        <Field label="逐位反转">
          <ResultBox value={summary.reversedBin} rows={4} />
        </Field>
        <div className="grid2">
          <Field label="按位取反（十六进制）">
            <ResultBox value={summary.invertedHex} rows={3} />
          </Field>
          <Field label="逐位反转（十六进制）">
            <ResultBox value={summary.reversedHex} rows={3} />
          </Field>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>二进制按 MSB 在前书写，和 `0b` 字面量、网络协议里的位图一致；LSB 在前常见于部分硬件寄存器文档。</li>
          <li>置位数（popcount）常用于布隆过滤器估算、权限位统计与汉明距离计算。</li>
          <li>「逐位反转」不是取反：`0b11000000` 反转后是 `0b00000011`，取反后是 `0b00111111`。</li>
          <li>UTF-16 文本会出现大量 0x00 字节，看到这种规律基本可以判断编码不是 UTF-8。</li>
          <li>本工具只处理单字节，多字节数值的大小端差异要看「浮点拆解」或「十六进制查看器」。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
