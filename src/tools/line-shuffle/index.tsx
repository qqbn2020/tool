import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => { const a = text.split(/\r?\n/); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a.join('\n') }

export default function Tool() {
  return <TextTool description='随机打乱文本各行的顺序。' fields={fields} transform={transform} />
}
