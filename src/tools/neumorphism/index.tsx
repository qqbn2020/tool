import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'bg', label: '背景色', def: '#e0e5ec' },
  { key: 'dist', label: '距离(px)', def: '9' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `.neu {\n  background: ${v.bg};\n  border-radius: 20px;\n  box-shadow: ${v.dist}px ${v.dist}px 16px #a3b1c6, ${v.dist}px ${v.dist}px 16px #ffffff;\n}\n.neu-pressed {\n  box-shadow: inset ${v.dist}px ${v.dist}px 16px #a3b1c6, inset -${v.dist}px -${v.dist}px 16px #ffffff;\n}`

export default function Tool() {
  return <TextTool description='生成新拟态(Neumorphism)阴影 CSS。' fields={fields} transform={transform} />
}
