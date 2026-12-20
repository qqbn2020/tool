import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '空格数', def: '4' },
  { key: 'dir', label: '方向', def: 't2s', options: [{"value":"t2s","label":"Tab→空格"},{"value":"s2t","label":"空格→Tab"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => v.dir === 't2s' ? text.replace(/\t/g, ' '.repeat(Number(v.n) || 4)) : text.replace(new RegExp(' '.repeat(Number(v.n) || 4), 'g'), '\t')

export default function Tool() {
  return <TextTool description='在 Tab 与空格之间互转，可设空格数。' fields={fields} transform={transform} />
}
