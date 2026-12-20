import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '生成条数', def: '10' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const surnames = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄']
      const names = ['伟', '芳', '娜', '敏', '静', '强', '磊', '洋']
      const domains = ['example.com', 'test.com', 'mail.com']
      let seed = 12345
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const pick = (a) => a[Math.floor(rnd() * a.length)]
      const out = ['id,name,email,phone,age']
      for (let i = 1; i <= Math.min(Number(v.n), 500); i++) {
        const name = pick(surnames) + pick(names)
        out.push(`${i},${name},user${i}@${pick(domains)},138${String(Math.floor(rnd() * 1e8)).padStart(8, '0')},${18 + Math.floor(rnd() * 45)}`)
      }
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='批量生成测试用的假用户数据。' fields={fields} transform={transform} />
}
