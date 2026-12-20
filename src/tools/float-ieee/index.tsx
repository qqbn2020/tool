import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

interface Part {
  label: string
  bits: string
  value: string
}

interface Breakdown {
  title: string
  hex: string
  binary: string
  parts: Part[]
  exact: string
  note: string
}

const toHex = (bits: string, width: number): string => {
  let out = ''
  for (let index = 0; index < width; index += 4) out += parseInt(bits.slice(index, index + 4), 2).toString(16).toUpperCase()
  return `0x${out}`
}

const classify = (exponentField: number, maxExponent: number, mantissa: string): string => {
  if (exponentField === 0) return /^0+$/.test(mantissa) ? '零' : '次正规数（subnormal）'
  if (exponentField === maxExponent) return /^0+$/.test(mantissa) ? '无穷大（Infinity）' : 'NaN'
  return '正规数（normal）'
}

const describe = (value: number): Breakdown[] => {
  const buffer = new ArrayBuffer(8)
  const view = new DataView(buffer)

  view.setFloat32(0, value, false)
  const f32 = view.getUint32(0, false).toString(2).padStart(32, '0')
  view.setFloat64(0, value, false)
  const f64 = view.getBigUint64(0, false).toString(2).padStart(64, '0')

  const build = (bits: string, expBits: number, mantBits: number, bias: number, title: string): Breakdown => {
    const sign = bits.slice(0, 1)
    const exponentField = bits.slice(1, 1 + expBits)
    const mantissa = bits.slice(1 + expBits)
    const expValue = parseInt(exponentField, 2)
    const mantissaValue = /^0+$/.test(mantissa) ? 0 : parseInt(mantissa, 2) / 2 ** mantBits
    const parts: Part[] = [
      { label: '符号位 s', bits: sign, value: sign === '1' ? '1 = 负数' : '0 = 正数' },
      { label: `指数位 e（${expBits} 位）`, bits: exponentField, value: `${expValue}（减偏移 ${bias} 后 = ${expValue - bias}）` },
      { label: `尾数位 f（${mantBits} 位）`, bits: mantissa, value: mantissaValue === 0 ? '0' : `1 + ${mantissaValue.toFixed(10)} = ${(1 + mantissaValue).toPrecision(12)}` },
      { label: '实际指数', bits: '', value: expValue === 0 ? `1 − ${bias} = ${1 - bias}（次正规）` : String(expValue - bias) },
    ]
    const ulp = 2 ** (expValue === 0 ? 1 - bias - mantBits : expValue - bias - mantBits)
    return {
      title,
      hex: toHex(bits, bits.length),
      binary: bits,
      parts,
      exact: value === 0 ? '0' : (sign === '1' ? '-' : '') + (expValue === 0 ? mantissaValue * 2 ** (1 - bias) : (1 + mantissaValue) * 2 ** (expValue - bias)).toPrecision(17),
      note: `${classify(expValue, 2 ** expBits - 1, mantissa)}，相邻可表示数间隔（ULP）≈ ${ulp.toExponential(3)}`,
    }
  }

  return [
    build(f32, 8, 23, 127, '单精度 binary32（4 字节）'),
    build(f64, 11, 52, 1023, '双精度 binary64（8 字节，JS 的 Number）'),
  ]
}

const fromHex = (raw: string): number | null => {
  const clean = raw.replace(/[^0-9a-fA-F]/g, '')
  if (clean.length !== 8 && clean.length !== 16) return null
  const buffer = new ArrayBuffer(8)
  const view = new DataView(buffer)
  if (clean.length === 8) {
    view.setUint32(0, parseInt(clean, 16), false)
    return view.getFloat32(0, false)
  }
  view.setBigUint64(0, BigInt('0x' + clean), false)
  return view.getFloat64(0, false)
}

export default function FloatIeeeTool() {
  const [mode, setMode] = useState<'value' | 'hex'>('value')
  const [raw, setRaw] = useState('0.1')
  const [hexRaw, setHexRaw] = useState('3DCCCCCD')

  const result = useMemo(() => {
    if (mode === 'hex') {
      const value = fromHex(hexRaw)
      if (value === null) return { error: '请输入 8 位（单精度）或 16 位（双精度）十六进制', list: [] as Breakdown[] }
      if (!Number.isFinite(value)) return { error: `这组位模式对应的不是有限数：${value}`, list: [] as Breakdown[] }
      return { error: '', list: describe(value) }
    }
    const value = Number(raw.trim())
    if (raw.trim() === '' || Number.isNaN(value)) return { error: '请输入一个十进制数（支持 1e-7、-3.5 这类写法）', list: [] as Breakdown[] }
    return { error: '', list: describe(value) }
  }, [mode, raw, hexRaw])

  return (
    <ToolLayout title="IEEE 754 浮点拆解" description="看一个数在内存里真正的样子：符号位、指数位、尾数位，以及它为什么不能精确表示 0.1">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'value', label: '十进制数' },
              { value: 'hex', label: '位模式 → 数值' },
            ]}
          />
        }
      >
        {mode === 'value' ? (
          <Field label="十进制数" hint="工程上常见的 0.1 + 0.2 ≠ 0.3 就是这里来的">
            <Input value={raw} onChange={setRaw} placeholder="0.1" ariaLabel="十进制数" />
          </Field>
        ) : (
          <Field label="十六进制位模式" hint="单精度 8 位（如 3DCCCCCD），双精度 16 位">
            <Input value={hexRaw} onChange={setHexRaw} placeholder="3DCCCCCD" ariaLabel="十六进制位模式" />
          </Field>
        )}
      </Panel>

      {result.error && (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0 }}>{result.error}</p>
        </Panel>
      )}

      {result.list.map((item) => (
        <Panel key={item.title} title={item.title}>
          <div className="mono" style={{ fontSize: 12.5, wordBreak: 'break-all', lineHeight: 1.9 }}>
            {item.binary}
          </div>
          <p className="faint" style={{ margin: '6px 0 12px' }}>
            {item.hex} · {item.note}
          </p>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 190 }}>字段</th>
                <th style={{ width: 260 }}>二进制</th>
                <th>含义</th>
              </tr>
            </thead>
            <tbody>
              {item.parts.map((part) => (
                <tr key={part.label}>
                  <td>{part.label}</td>
                  <td className="mono" style={{ wordBreak: 'break-all' }}>{part.bits || '—'}</td>
                  <td className="mono">{part.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ResultBox value={`精确值：${item.exact}`} rows={1} />
        </Panel>
      ))}

      <Panel title="为什么 0.1 存不下">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          十进制 0.1 转成二进制是无限循环的 0.0(0011)，尾数位数有限只能截断，于是实际存下的值比 0.1 略大一点；
          两个这样的近似值相加，误差就露出来了。凡是需要精确小数（金额、税率）的场景，用整数分或字符串 + 定点计算，
          不要用浮点数相加后判等。
        </p>
      </Panel>
    </ToolLayout>
  )
}
