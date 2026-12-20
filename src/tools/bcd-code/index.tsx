import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const digitsOf = (n: number) => String(Math.trunc(Math.abs(n)))

const toBcdDigits = (n: number) =>
  digitsOf(n)
    .split('')
    .map(d => d.charCodeAt(0) - 48)
    .map(d => d.toString(2).padStart(4, '0'))

const packedHex = (bits: string[]) => {
  const padded = [...bits]
  if (padded.length % 2 === 1) padded.unshift('0000')
  const bytes: string[] = []
  for (let i = 0; i < padded.length; i += 2) {
    bytes.push((parseInt(padded[i], 2) * 16 + parseInt(padded[i + 1], 2)).toString(16).toUpperCase().padStart(2, '0'))
  }
  return bytes
}

export default function BcdCodeTool() {
  const [mode, setMode] = useState<'dec2bcd' | 'bcd2dec'>('dec2bcd')
  const [dec, setDec] = useState('2026')
  const [bcd, setBcd] = useState('0010 0000 0010 0110')
  const toast = useToast()

  const result = useMemo(() => {
    if (mode === 'dec2bcd') {
      const n = Number(dec)
      if (!Number.isFinite(n)) return { ok: false as const, error: '请输入整数' }
      const bits = toBcdDigits(n)
      const hex = packedHex(bits)
      const invalid = bits.some(b => parseInt(b, 2) > 9)
      return { ok: true as const, bits, hex, invalid, decValue: n }
    }
    const clean = bcd.replace(/[\s,]/g, '').replace(/^(0x)?/i, '')
    let bits: string[] = []
    if (/^[01]{4,}$/.test(clean) && clean.length % 4 === 0) {
      bits = clean.match(/.{4}/g) ?? []
    } else if (/^[0-9A-Fa-f]+$/.test(clean)) {
      bits = clean
        .split('')
        .map(ch => parseInt(ch, 16).toString(2).padStart(4, '0'))
    } else {
      return { ok: false as const, error: '请输入每 4 位一组的二进制或十六进制 BCD' }
    }
    const digits = bits.map(b => parseInt(b, 2))
    const invalid = digits.some(d => d > 9)
    return { ok: true as const, bits, hex: packedHex(bits), invalid, decValue: Number(digits.join('')) }
  }, [mode, dec, bcd])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(result.invalid ? '⚠ 存在非法 BCD 位组（8421 中不应出现 1010–1111）' : '✓ 全部位组均为合法 BCD 数字')
    lines.push(`十进制值：${result.decValue}`)
    lines.push(`BCD 位数：${result.bits.length} 个半字节`)
    lines.push(`压缩 BCD（十六进制）：${result.hex.join(' ')}`)
    lines.push('')
    lines.push('逐位对照：')
    digitsOf(result.decValue)
      .split('')
      .forEach((d, i) => {
        const b = result.bits[i] ?? '----'
        lines.push(`  数字 ${d}\t8421 = ${b[0]}${b[1]}${b[2]}${b[3]}\t权重 ${b.split('').map((x, k) => (x === '1' ? [8, 4, 2, 1][k] : 0)).filter(Boolean).reduce((a, c) => a + c, 0)}`)
      })
    lines.push('')
    lines.push('8421 码权重：8 4 2 1，每 4 位表示一个十进制数字，因此 12 不是 1100 而是 0001 0010。')
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout title="BCD 码转换" description="十进制与 8421 BCD 互转，给出压缩 BCD 的十六进制写法与逐位权重核对。">
      <Panel title="方向">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'dec2bcd' | 'bcd2dec')}
          options={[
            { value: 'dec2bcd', label: '十进制 → BCD' },
            { value: 'bcd2dec', label: 'BCD → 十进制' },
          ]}
        />
      </Panel>

      <Panel title="输入">
        {mode === 'dec2bcd' ? (
          <Field label="十进制整数">
            <Input value={dec} onChange={setDec} type="number" step={1} ariaLabel="十进制" />
          </Field>
        ) : (
          <Field label="BCD 码" hint="支持二进制分组（0010 0000）或十六进制（20 26）">
            <Input value={bcd} onChange={setBcd} ariaLabel="BCD" />
          </Field>
        )}
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <span className="chip chip-ok mono">{result.bits.join(' ')}</span>
              <span className="chip mono">0x{result.hex.join('')}</span>
              <span className="chip mono">{result.bits.length} 个半字节</span>
              {result.invalid && <span className="chip mono">含非法位组</span>}
            </div>
          </Panel>

          <Panel title="逐位对照">
            <table className="data-table">
              <thead><tr><th>#</th><th>BCD 位组</th><th>8</th><th>4</th><th>2</th><th>1</th><th>十进制</th></tr></thead>
              <tbody>
                {result.bits.map((b, i) => (
                  <tr key={i}>
                    <td className="mono">{i + 1}</td>
                    <td className="mono">{b}</td>
                    {[0, 1, 2, 3].map(k => (
                      <td key={k} className="mono">{b[k] === '1' ? [8, 4, 2, 1][k] : '·'}</td>
                    ))}
                    <td className="mono">{parseInt(b, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>8421 码每个十进制数字占 4 位，12 编码为 0001 0010，而不是二进制的 1100。</li>
          <li>压缩 BCD 把两个半字节塞进一个字节，2026 就是 0x20 0x26。</li>
          <li>1010–1111 在 BCD 中是非法组合，只有十六进制与 BCD 混用（如 RTC 芯片寄存器）时才可能读到。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
