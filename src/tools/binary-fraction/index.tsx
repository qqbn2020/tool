import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

const decToBinaryFraction = (text: string): { whole: string; frac: string; cycle: string; digits: number } | string => {
  const cleaned = text.trim()
  if (!/^\d*\.?\d+$/.test(cleaned)) return '请输入非负十进制数（形如 0.1 或 12.375）'
  const [intPart = '0', fracPart = ''] = cleaned.split('.')
  const whole = BigInt(intPart || '0').toString(2)
  if (fracPart === '') return { whole, frac: '0', cycle: '', digits: 0 }
  let numerator = BigInt(fracPart)
  const denominator = 10n ** BigInt(fracPart.length)
  if (numerator === 0n) return { whole, frac: '0', cycle: '', digits: 0 }
  const seen = new Map<string, number>()
  let bits = ''
  for (let step = 0; step < 200; step++) {
    const key = numerator.toString()
    const known = seen.get(key)
    if (known !== undefined) {
      return { whole, frac: bits.slice(0, known), cycle: bits.slice(known), digits: bits.length }
    }
    seen.set(key, step)
    numerator *= 2n
    if (numerator >= denominator) {
      bits += '1'
      numerator -= denominator
    } else {
      bits += '0'
    }
    if (numerator === 0n) return { whole, frac: bits, cycle: '', digits: bits.length }
  }
  return { whole, frac: bits, cycle: '', digits: bits.length }
}

const binToDecimal = (text: string): string => {
  const cleaned = text.trim()
  if (!/^[01]*\.?[01]+$|^[01]+\.$/.test(cleaned)) return '请输入只含 0/1 与小数点的数'
  const [intPart, fracPart = ''] = cleaned.split('.')
  let whole = 0
  for (const char of intPart === '' ? '0' : intPart) whole = whole * 2 + Number(char)
  let frac = 0
  for (let index = 0; index < fracPart.length; index++) {
    frac += Number(fracPart[index]) / 2 ** (index + 1)
  }
  return String(whole + frac)
}

const float32 = (value: number): string => {
  const view = new DataView(new ArrayBuffer(4))
  view.setFloat32(0, value)
  const raw = view.getUint32(0)
  const bits = raw.toString(2).padStart(32, '0')
  const sign = bits[0] === '1' ? '-' : '+'
  const exponent = Number.parseInt(bits.slice(1, 9), 2) - 127
  const mantissa = bits.slice(9)
  return `符号 ${sign} 指数 ${exponent} 尾数 ${mantissa.slice(0, 8)}…（0x${raw.toString(16).padStart(8, '0')}）`
}

export default function BinaryFractionTool() {
  const [mode, setMode] = useState<'dec' | 'bin'>('dec')
  const [dec, setDec] = useState('0.1')
  const [bin, setBin] = useState('0.0001100110011')

  const decResult = useMemo(() => decToBinaryFraction(dec), [dec])
  const binResult = useMemo(() => binToDecimal(bin), [bin])

  return (
    <ToolLayout title="二进制小数转换" description="0.1 为什么在计算机里存不准？看循环节就明白了">
      <Panel
        title="转换方向"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'dec' | 'bin')}
            options={[
              { value: 'dec', label: '十进制 → 二进制' },
              { value: 'bin', label: '二进制 → 十进制' },
            ]}
          />
        }
      >
        {mode === 'dec' ? (
          <>
            <Field label="十进制数" hint="支持小数，如 0.1、12.375">
              <Input value={dec} onChange={setDec} placeholder="0.1" ariaLabel="十进制数" />
            </Field>
            {typeof decResult === 'string' ? (
              <p className="faint" style={{ marginTop: 12, color: 'var(--danger)' }}>{decResult}</p>
            ) : (
              <>
                <ResultBox value={`${decResult.whole}.${decResult.frac}${decResult.cycle ? `(${decResult.cycle})` : ''}`} rows={3} />
                <table className="data-table" style={{ marginTop: 12 }}>
                  <tbody>
                    <tr>
                      <td style={{ width: 170 }}>完整写法</td>
                      <td className="mono" style={{ wordBreak: 'break-all' }}>
                        {decResult.whole}.{decResult.frac}
                        {decResult.cycle ? (
                          <span style={{ color: 'var(--warning)' }}>({decResult.cycle})… 循环节长度 {decResult.cycle.length}</span>
                        ) : (
                          <span className="faint">（有限小数，已精确结束）</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td>小数位数</td>
                      <td className="mono">{decResult.digits} 位</td>
                    </tr>
                    <tr>
                      <td>单精度 float32</td>
                      <td className="mono" style={{ fontSize: 12.5 }}>{float32(Number(dec))}</td>
                    </tr>
                  </tbody>
                </table>
                {decResult.cycle && (
                  <p className="faint" style={{ marginTop: 10 }}>
                    循环节意味着这个十进制小数在二进制里没有精确表示，只能截断存储——这就是
                    {' '}<code className="mono">0.1 + 0.2 !== 0.3</code> 的根源。金额请用整数（分）或字符串。
                  </p>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <Field label="二进制数" hint="如 0.0001100110011 或 1011.101">
              <Input value={bin} onChange={setBin} placeholder="0.0001100110011" ariaLabel="二进制数" />
            </Field>
            <ResultBox value={binResult} rows={2} />
            <p className="faint" style={{ marginTop: 10 }}>
              按位精确求和，不按 IEEE 754 舍入；要看存储误差请切到十进制方向看 float32 那一行。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
