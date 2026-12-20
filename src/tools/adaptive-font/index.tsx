import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'base', label: '基础字号(px)', def: '16' },
  { key: 'scale', label: '缩放比例', def: '1.25' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const b = Number(v.base), s = Number(v.scale)
      const sizes = [0.64, 0.8, 1, 1.25, 1.563, 1.953, 2.441].map((x) => (b * x).toFixed(1))
      return `/* 字号阶梯 (base=${b}px, scale=${s}) */\n--text-xs: ${sizes[0]}px;\n--text-sm: ${sizes[1]}px;\n--text-base: ${sizes[2]}px;\n--text-lg: ${sizes[3]}px;\n--text-xl: ${sizes[4]}px;\n--text-2xl: ${sizes[5]}px;\n--text-3xl: ${sizes[6]}px;\n\n/* 响应式 clamp */\n--fluid: clamp(${sizes[2]}px, 1rem + 0.5vw, ${sizes[5]}px);`
    }

export default function Tool() {
  return <TextTool description='生成响应式字号阶梯 CSS。' fields={fields} transform={transform} />
}
