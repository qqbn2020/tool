import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '生成条数', def: '20' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const methods = ['GET', 'POST', 'PUT', 'DELETE']
      const paths = ['/api/users', '/api/orders', '/home', '/login', '/product/1']
      const codes = [200, 200, 200, 404, 500, 301]
      let seed = 999
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const pick = (a) => a[Math.floor(rnd() * a.length)]
      const out = [] as any[]
      for (let i = 0; i < Math.min(Number(v.n), 500); i++) {
        const ip = `192.168.${Math.floor(rnd() * 255)}.${Math.floor(rnd() * 255)}`
        const time = new Date(Date.now() - i * 60000).toISOString().slice(0, 19)
        out.push(`${ip} - - [${time}] "${pick(methods)} ${pick(paths)} HTTP/1.1" ${pick(codes)} ${Math.floor(rnd() * 5000)}`)
      }
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='生成测试用的访问日志。' fields={fields} transform={transform} />
}
