import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const cleaned = text
        .replace(/(utm_source|utm_medium|utm_campaign|utm_term|utm_content|fbclid|gclid)=[^&\s]+&?/g, '')
        .replace(/[\u200B-\u200F\u2060\uFEFF]/g, '')
        .replace(/[?&]$/, '')
      return `${cleaned}\n\n[已移除 UTM/fbclid/gclid 等追踪参数与隐藏字符]`
    }

export default function Tool() {
  return <TextTool description='清除复制内容中的隐藏格式与追踪参数。' fields={fields} transform={transform} />
}
