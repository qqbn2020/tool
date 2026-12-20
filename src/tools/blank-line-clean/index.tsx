import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'mode', label: '处理方式', def: 'remove', options: [{"value":"remove","label":"删除所有空行"},{"value":"merge","label":"合并连续空行为一个"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => v.mode === 'merge' ? text.replace(/\n{2,}/g, '\n\n') : text.split(/\r?\n/).filter((x) => x.trim().length > 0).join('\n')

export default function Tool() {
  return <TextTool description='删除空行或合并连续空行。' fields={fields} transform={transform} />
}
