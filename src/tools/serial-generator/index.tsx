import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'prefix', label: '前缀', def: 'ORD' },
  { key: 'n', label: '数量', def: '20' },
  { key: 'len', label: '数字位数', def: '6' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const out = [] as any[]
      for (let i = 1; i <= Math.min(Number(v.n), 1000); i++) out.push(`${v.prefix}${String(i).padStart(Number(v.len) || 6, '0')}`)
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='按规则批量生成序列号或订单号。' fields={fields} transform={transform} />
}
