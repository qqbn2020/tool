import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'from', label: '原分隔符', def: ',', options: [{"value":",","label":"逗号"},{"value":"\t","label":"Tab"},{"value":";","label":"分号"},{"value":"|","label":"竖线"}] },
  { key: 'to', label: '目标分隔符', def: '\t', options: [{"value":",","label":"逗号"},{"value":"\t","label":"Tab"},{"value":";","label":"分号"},{"value":"|","label":"竖线"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((line) => line.split(v.from).join(v.to)).join('\n')

export default function Tool() {
  return <TextTool description='在逗号、制表符、分号等分隔符之间转换 CSV。' fields={fields} transform={transform} />
}
