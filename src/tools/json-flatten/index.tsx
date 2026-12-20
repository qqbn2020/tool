import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      try {
        const obj = JSON.parse(text), out: Record<string, any> = {}
        const walk = (o, pre) => {
          if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, val] of Object.entries(o)) walk(val, pre ? pre + '.' + k : k)
          else out[pre] = o
        }
        walk(obj, '')
        return Object.entries(out).map(([k, val]) => `${k} = ${JSON.stringify(val)}`).join('\n')
      } catch { return 'JSON 解析失败，请检查格式' }
    }

export default function Tool() {
  return <TextTool description='把嵌套 JSON 压平成点号路径的键值。' fields={fields} transform={transform} />
}
