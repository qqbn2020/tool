import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const before = text.length
      const cleaned = text.replace(/[\u200B-\u200F\u2060\uFEFF\u200B-\u200D]/g, '')
      return `${cleaned}\n\n[已清除 ${before - cleaned.length} 个不可见字符]`
    }

export default function Tool() {
  return <TextTool description='清除文本中的零宽字符与不可见字符。' fields={fields} transform={transform} />
}
