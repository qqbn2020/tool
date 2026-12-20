import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'lh', label: '行高', def: '1.6' },
  { key: 'ls', label: '字距(px)', def: '0.5' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `.text {\n  line-height: ${v.lh};\n  letter-spacing: ${v.ls}px;\n}\n\n/* 预览文字 */\n${text || '示例文本 Example Text'}`

export default function Tool() {
  return <TextTool description='生成 line-height 与 letter-spacing 的 CSS。' fields={fields} transform={transform} />
}
