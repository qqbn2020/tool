import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'sep', label: '分隔符', def: ',' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(v.sep).map((x) => x.trim()).filter((x) => x).join('\n')

export default function Tool() {
  return <TextTool description='按指定分隔符把一行拆成多行。' fields={fields} transform={transform} />
}
