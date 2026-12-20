import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cleaned = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      return `${cleaned}\n\n[已清除 ${text.length - cleaned.length} 个隐藏字符]`
    }

export default function Tool() {
  return <TextTool description='清除文本中的隐藏格式与不可见字符。' fields={fields} transform={transform} />
}
