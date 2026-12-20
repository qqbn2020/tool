import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '每级空格数', def: '2' },
  { key: 'dir', label: '方向', def: 's2t', options: [{"value":"s2t","label":"空格→Tab"},{"value":"t2s","label":"Tab→空格"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => v.dir === 's2t'
      ? text.replace(new RegExp('^ {' + (Number(v.n) || 2) + '}', 'gm'), '\t')
      : text.replace(/^\t/gm, ' '.repeat(Number(v.n) || 2))

export default function Tool() {
  return <TextTool description='在空格缩进与 Tab 缩进之间转换。' fields={fields} transform={transform} />
}
