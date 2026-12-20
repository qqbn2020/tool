import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.replace(/[ \t]{2,}/g, ' ')

export default function Tool() {
  return <TextTool description='把连续多个空格压缩成一个。' fields={fields} transform={transform} />
}
