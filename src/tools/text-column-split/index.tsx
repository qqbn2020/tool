import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'sep', label: '分隔符', def: ' ' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((line) => line.split(v.sep).map((x) => x.trim()).join('\t')).join('\n')

export default function Tool() {
  return <TextTool description='按关键词或位置把文本列切开。' fields={fields} transform={transform} />
}
