import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      let h1 = 5381, h2 = 52711
      for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h1 = (h1 * 33 + c) >>> 0; h2 = (h2 * 33 + c) >>> 0 }
      return `DJB2:    ${h1.toString(16).padStart(8, '0')}\nDJB2-b:  ${h2.toString(16).padStart(8, '0')}\n长度:    ${text.length} 字符`
    }

export default function Tool() {
  return <TextTool description='用简单哈希算法生成文本指纹。' fields={fields} transform={transform} />
}
