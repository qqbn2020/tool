import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'color', label: '阴影色', def: '#000000' },
  { key: 'x', label: 'X 偏移', def: '2' },
  { key: 'y', label: 'Y 偏移', def: '2' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `.art-text {\n  text-shadow: ${v.x}px ${v.y}px 4px ${v.color};\n  font-weight: bold;\n  font-size: 2em;\n}\n\n/* 描边效果 */\n.stroke {\n  -webkit-text-stroke: 1px ${v.color};\n  color: transparent;\n}\n\n预览: ${text || 'Art Text'}`

export default function Tool() {
  return <TextTool description='生成文字阴影与描边效果 CSS。' fields={fields} transform={transform} />
}
