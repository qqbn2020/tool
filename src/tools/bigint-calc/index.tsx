import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const fields: CalcToolProps['fields'] = [
  { key: 'a', label: '整数 a', def: '12345678901234567890' },
  { key: 'b', label: '整数 b', def: '9876543210' },
]

const compute: CalcToolProps['compute'] = (_v, raw) => {
      try {
        const A = BigInt(raw.a.trim()), B = BigInt(raw.b.trim())
        return {
          rows: [['a + b', (A + B).toString()], ['a − b', (A - B).toString()], ['a × b', (A * B).toString()], ['a ÷ b', B !== 0n ? (A / B).toString() : '除零错误'], ['a mod b', B !== 0n ? (A % B).toString() : '—']],
          notes: '基于 BigInt 精确运算，无浮点误差。',
        }
      } catch { return { rows: [['错误', '请输入合法整数']], notes: '' } }
    }

export default function Tool() {
  return <CalcTool description='用 BigInt 做大整数加减乘幂运算，无精度损失。' fields={fields} compute={compute} />
}
