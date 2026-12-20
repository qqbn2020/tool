import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'pre', label: '前缀', def: '' },
  { key: 'suf', label: '后缀', def: '' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((line) => `${v.pre}${line}${v.suf}`).join('\n')

export default function Tool() {
  return <TextTool description='批量给每行添加前缀和后缀。' fields={fields} transform={transform} />
}
