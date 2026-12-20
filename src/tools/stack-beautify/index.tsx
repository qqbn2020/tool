import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.replace(/at\s+/g, '\n  at ').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join('\n')

export default function Tool() {
  return <TextTool description='把压缩的错误堆栈整理成可读格式。' fields={fields} transform={transform} />
}
