import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.replace(/[ \t]+$/gm, '').replace(/\r\n|\r/g, '\n')

export default function Tool() {
  return <TextTool description='清除行尾多余空格与统一换行符。' fields={fields} transform={transform} />
}
