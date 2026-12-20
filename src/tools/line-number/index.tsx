import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'start', label: '起始编号', def: '1' },
  { key: 'sep', label: '分隔符', def: '. ' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((line, i) => `${Number(v.start) + i}${v.sep}${line}`).join('\n')

export default function Tool() {
  return <TextTool description='给每行添加行号，可设置起始与分隔符。' fields={fields} transform={transform} />
}
