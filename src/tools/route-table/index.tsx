import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'prefix', label: '路径前缀', def: '/api' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
      const [path, method = 'GET'] = line.split(/\s+/)
      return `  { method: '${method.toUpperCase()}', path: '${v.prefix}${path}', handler: ${path.replace(/[^a-zA-Z0-9]/g, '') || 'handler'} }`
    }).join(',\n')

export default function Tool() {
  return <TextTool description='由路径列表生成路由定义代码。' fields={fields} transform={transform} />
}
