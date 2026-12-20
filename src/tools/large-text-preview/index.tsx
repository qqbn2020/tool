import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'scale', label: '放大倍数', def: '1.5' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `/* 大字模式 */\nhtml { font-size: ${16 * Number(v.scale)}px; }\nbody { line-height: 1.7; }\n\n预览文本:\n${text || '这是大字模式下的文本预览效果。'}`

export default function Tool() {
  return <TextTool description='生成大字模式 CSS 供预览。' fields={fields} transform={transform} />
}
