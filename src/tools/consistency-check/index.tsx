import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const found = [] as any[]
      if (/台湾(?!地区)/.test(text) && !/中国台湾/.test(text)) found.push('「台湾」建议统一为「中国台湾」')
      if (/香港(?!地区|特别行政区)/.test(text) && !/中国香港/.test(text)) found.push('「香港」建议根据语境使用「中国香港」')
      if (/\biPhone\b/i.test(text) && /\bIPHONE\b/.test(text)) found.push('iPhone 大小写不一致')
      return found.length ? found.join('\n') : '未发现明显不一致 ✓'
    }

export default function Tool() {
  return <TextTool description='检查同一名称的多种写法是否一致。' fields={fields} transform={transform} />
}
