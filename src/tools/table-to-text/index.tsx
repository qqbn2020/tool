import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((line) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()).join('\t')).filter((x) => !/^-{2,}/.test(x.replace(/\t/g, ''))).join('\n')

export default function Tool() {
  return <TextTool description='把 Markdown 或 CSV 表格转成纯文本行。' fields={fields} transform={transform} />
}
