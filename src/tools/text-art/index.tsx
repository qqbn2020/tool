import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'mode', label: '排版方式', def: 'vertical', options: [{"value":"vertical","label":"竖排"},{"value":"circle","label":"环形"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => v.mode === 'vertical'
      ? `.vertical-text {\n  writing-mode: vertical-rl;\n  text-orientation: upright;\n  letter-spacing: 0.2em;\n}\n\n预览:\n${text || '中文竖排排版'}`
      : `.circle-text {\n  writing-mode: vertical-rl;\n  transform: rotate(180deg);\n  border-radius: 50%;\n}\n\n注: 复杂环形文字建议使用 SVG textPath。`

export default function Tool() {
  return <TextTool description='生成竖排、弧形等文字排版 CSS。' fields={fields} transform={transform} />
}
