import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'size', label: '字号(em)', def: '3' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `p::first-letter {\n  float: left;\n  font-size: ${v.size}em;\n  line-height: 1;\n  margin-right: 0.1em;\n  font-weight: bold;\n}\n\n预览段落:\n${text || '这是一个首字下沉的排版示例段落。'}`

export default function Tool() {
  return <TextTool description='生成 CSS 首字下沉效果。' fields={fields} transform={transform} />
}
