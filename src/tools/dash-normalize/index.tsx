import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'target', label: '统一为', def: '——', options: [{"value":"——","label":"中文破折号 ——"},{"value":"—","label":"短破折号 —"},{"value":"--","label":"双连字符 --"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.replace(/——|—+|--+|–+/g, v.target)

export default function Tool() {
  return <TextTool description='统一各种破折号与连字符。' fields={fields} transform={transform} />
}
