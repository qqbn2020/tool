import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((x) => x.replace(/^[\s\uFEFF]+|[\s\uFEFF]+$/g, '')).filter((x) => x).join('\n')

export default function Tool() {
  return <TextTool description='去除空行、首尾空格与不可见字符。' fields={fields} transform={transform} />
}
