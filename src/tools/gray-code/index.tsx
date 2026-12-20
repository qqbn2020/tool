import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toBin = (n: number, width: number) => n.toString(2).padStart(width, '0')

const binToGray = (n: number) => n ^ (n >> 1)

const grayToBin = (g: number) => {
  let n = 0
  let temp = g
  while (temp > 0) {
    n ^= temp
    temp >>= 1
  }
  return n
}

const excess3 = (d: number) => (d + 3).toString(2).padStart(4, '0')

export default function GrayCodeTool() {
  const [value, setValue] = useState('13')
  const toast = useToast()

  const n = Math.floor(Number(value))

  const result = useMemo(() => {
    if (!Number.isFinite(n) || n < 0) return { ok: false as const, error: '请输入非负整数' }
    const width = Math.max(4, n.toString(2).length)
    const gray = binToGray(n)
    const back = grayToBin(gray)
    const bits = toBin(n, width)
    const grayBits = toBin(gray, width)
    // 找出格雷码中哪一位不同（用于展示相邻性）
    return {
      ok: true as const,
      width, bits, grayBits, back,
      grayValue: gray,
      digits: String(n).split('').map(d => ({ d, bcd: (Number(d)).toString(2).padStart(4, '0'), e3: excess3(Number(d)) })),
    }
  }, [n])

  const sequence = useMemo(() => {
    if (!result.ok) return []
    return Array.from({ length: 16 }, (_, i) => {
      const g = binToGray(i)
      return { i, bin: toBin(i, 4), gray: toBin(g, 4) }
    })
  }, [result])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`数值：${n}`)
    lines.push(`二进制：  ${result.bits}`)
    lines.push(`格雷码：  ${result.grayBits}（${result.grayValue}）`)
    lines.push(`格雷码还原：${result.back} ${result.back === n ? '✓ 与原文一致' : '✗'}`)
    lines.push('')
    lines.push('转换规则：G = B XOR (B >> 1)；还原时逐位累积异或。')
    lines.push('')
    lines.push('十进制各位的编码：')
    lines.push('  数字\tBCD(8421)\t余三码')
    result.digits.forEach(d => lines.push(`  ${d.d}\t${d.bcd}\t\t${d.e3}`))
    lines.push('')
    lines.push('0–15 的四位格雷码表：')
    sequence.forEach(s => lines.push(`  ${String(s.i).padStart(2)}\t${s.bin}\t${s.gray}`))
    lines.push('')
    lines.push('格雷码的价值：相邻两个数只变化 1 位，因此旋转编码器、跨时钟域采样时不会出现多位同时翻转的毛刺。')
    return lines.join('\n')
  }, [result, sequence, n])

  return (
    <ToolLayout title="格雷码与余三码" description="十进制、二进制、格雷码、余三码互转，并列出 0–15 的完整格雷码表。">
      <Panel title="输入">
        <Field label="非负整数" hint="格雷码宽度自动取二进制所需位数（至少 4 位）">
          <Input value={value} onChange={setValue} type="number" min={0} step={1} ariaLabel="数值" />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <span className="chip mono">二进制 {result.bits}</span>
              <span className="chip chip-ok mono">格雷码 {result.grayBits}</span>
              <span className="chip mono">还原 {result.back}</span>
            </div>
          </Panel>

          <Panel title="十进制各位编码">
            <table className="data-table">
              <thead><tr><th>数字</th><th>BCD（8421）</th><th>余三码</th></tr></thead>
              <tbody>
                {result.digits.map((d, i) => (
                  <tr key={i}>
                    <td className="mono">{d.d}</td>
                    <td className="mono">{d.bcd}</td>
                    <td className="mono">{d.e3}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="0–15 格雷码表">
            <table className="data-table">
              <thead><tr><th>十进制</th><th>二进制</th><th>格雷码</th></tr></thead>
              <tbody>
                {sequence.map(s => (
                  <tr key={s.i}>
                    <td className="mono">{s.i}</td>
                    <td className="mono">{s.bin}</td>
                    <td className="mono">{s.gray}</td>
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
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>格雷码公式：G = B ⊕ (B ≫ 1)，逆变换是把格雷码逐位前缀异或回去。</li>
          <li>余三码（Excess-3）是十进制数加 3 后的四位二进制，属于自补码，做减法时可借用补码特性。</li>
          <li>格雷码在位数增加时首位补 0 即可，不存在进位连锁，因此适合机械位置编码。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
