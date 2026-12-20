import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'cols', label: '列名(逗号分隔)', def: 'name,age,city' },
  { key: 'n', label: '行数', def: '10' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cols = v.cols.split(',').map((x) => x.trim()).filter(Boolean)
      const pool = ['北京', '上海', '广州', '深圳', '杭州', '成都']
      let seed = 777
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const out = [cols.join(',')]
      for (let i = 0; i < Math.min(Number(v.n), 500); i++) out.push(cols.map((c) => /age|年龄/.test(c) ? String(18 + Math.floor(rnd() * 45)) : /city|城市/.test(c) ? pool[Math.floor(rnd() * pool.length)] : `${c}_${i + 1}`).join(','))
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='按指定列生成假数据 CSV。' fields={fields} transform={transform} />
}
