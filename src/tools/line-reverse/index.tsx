import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).reverse().join('\n')

export default function Tool() {
  return <TextTool description='把文本各行的顺序整体颠倒。' fields={fields} transform={transform} />
}
