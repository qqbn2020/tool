import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((x) => x.trim()).join('\n')

export default function Tool() {
  return <TextTool description='去除每行首尾的空白字符。' fields={fields} transform={transform} />
}
