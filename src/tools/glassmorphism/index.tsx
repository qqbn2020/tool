import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'blur', label: '模糊度(px)', def: '10' },
  { key: 'alpha', label: '透明度', def: '0.15' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `.glass {\n  background: rgba(255, 255, 255, ${v.alpha});\n  backdrop-filter: blur(${v.blur}px);\n  -webkit-backdrop-filter: blur(${v.blur}px);\n  border: 1px solid rgba(255, 255, 255, 0.3);\n  border-radius: 16px;\n  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);\n}`

export default function Tool() {
  return <TextTool description='生成玻璃拟态(毛玻璃)效果的 CSS。' fields={fields} transform={transform} />
}
