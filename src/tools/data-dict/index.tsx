import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      try {
        const obj = JSON.parse(text)
        if (!Array.isArray(obj)) return '请输入 JSON 数组'
        const fields: Record<string, any> = {}
        for (const item of obj.slice(0, 100)) if (item && typeof item === 'object') for (const [k, v] of Object.entries(item)) (fields[k] ||= new Set()).add(Array.isArray(v) ? 'array' : typeof v)
        return '| 字段 | 类型 |\n|------|------|\n' + Object.entries(fields).map(([k, types]) => `| ${k} | ${[...types].join('/')} |`).join('\n')
      } catch { return 'JSON 解析失败' }
    }

export default function Tool() {
  return <TextTool description='从 JSON 推断字段类型生成数据字典。' fields={fields} transform={transform} />
}
