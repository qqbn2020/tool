import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const toNumber = (raw: string): number => {
  const text = raw.trim().toLowerCase()
  if (!text) throw new Error('请输入数字')
  if (/^0x[0-9a-f]+$/.test(text)) return Number.parseInt(text.slice(2), 16)
  if (/^0b[01]+$/.test(text)) return Number.parseInt(text.slice(2), 2)
  if (/^0o[0-7]+$/.test(text)) return Number.parseInt(text.slice(2), 8)
  if (!/^-?\d+$/.test(text)) throw new Error(`「${raw}」不是整数（可用 0x / 0b / 0o 前缀）`)
  return Number.parseInt(text, 10)
}

const bits32 = (value: number): string => (value >>> 0).toString(2).padStart(32, '0').replace(/(.{8})(?=.)/g, '$1 ')

const hex32 = (value: number): string => `0x${(value >>> 0).toString(16).toUpperCase().padStart(8, '0')}`

export default function BitwiseTool() {
  const [left, setLeft] = useState('0b1100')
  const [right, setRight] = useState('0b1010')

  const out = useMemo(() => {
    try {
      const a = toNumber(left)
      const b = toNumber(right)
      if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) throw new Error('超出安全整数范围')
      const rows: { op: string; expr: string; value: number }[] = [
        { op: '与 AND', expr: 'a & b', value: a & b },
        { op: '或 OR', expr: 'a | b', value: a | b },
        { op: '异或 XOR', expr: 'a ^ b', value: a ^ b },
        { op: '取反 NOT a', expr: '~a', value: ~a },
        { op: '左移 a << 1', expr: 'a << 1', value: a << 1 },
        { op: '算术右移 a >> 1', expr: 'a >> 1', value: a >> 1 },
        { op: '逻辑右移 a >>> 1', expr: 'a >>> 1', value: a >>> 1 },
      ]
      return {
        error: '',
        a,
        b,
        aBits: bits32(a),
        bBits: bits32(b),
        aHex: hex32(a),
        bHex: hex32(b),
        rows,
        xorSet: (a ^ b) > 0 ? (a ^ b).toString(2).split('').filter((char) => char === '1').length : 0,
      }
    } catch (err) {
      return { error: err instanceof Error ? err.message : '解析失败', a: 0, b: 0, aBits: '', bBits: '', aHex: '', bHex: '', rows: [], xorSet: 0 }
    }
  }, [left, right])

  return (
    <ToolLayout title="位运算计算器" description="写权限位、标志位、哈希掩码时，把二进制摆出来比在心里数快得多">
      <Panel title="操作数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="a" inline hint="支持 0b / 0x / 0o">
            <Input value={left} onChange={setLeft} placeholder="0b1100" ariaLabel="操作数 a" />
          </Field>
          <Field label="b" inline hint="同上">
            <Input value={right} onChange={setRight} placeholder="0b1010" ariaLabel="操作数 b" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="操作数表示">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 90 }}>a</td>
                  <td className="mono">{out.a}　<span className="faint">{out.aHex}</span></td>
                </tr>
                <tr>
                  <td />
                  <td className="mono faint" style={{ wordBreak: 'break-all' }}>{out.aBits}</td>
                </tr>
                <tr>
                  <td>b</td>
                  <td className="mono">{out.b}　<span className="faint">{out.bHex}</span></td>
                </tr>
                <tr>
                  <td />
                  <td className="mono faint" style={{ wordBreak: 'break-all' }}>{out.bBits}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="运算结果">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>运算</th>
                  <th style={{ width: 110 }}>十进制</th>
                  <th style={{ width: 130 }}>十六进制</th>
                  <th>32 位二进制</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map((row) => (
                  <tr key={row.op}>
                    <td>{row.op}</td>
                    <td className="mono">{row.value}</td>
                    <td className="mono faint">{hex32(row.value)}</td>
                    <td className="mono faint" style={{ wordBreak: 'break-all', fontSize: 11.5 }}>{bits32(row.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              JavaScript 的位运算是按 32 位有符号整数做的：<code className="mono">&gt;&gt;</code> 保留符号位（负数右移还是负数），
              <code className="mono">&gt;&gt;&gt;</code> 用 0 补高位。PHP / Java / Go 里整数位宽不同，超过 2³¹ 的结果会对不上。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
