import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const seen = new Set(), out = [] as any[]
      for (const line of text.split(/\r?\n/)) { if (!seen.has(line)) { seen.add(line); out.push(line) } }
      return out.join('\n') + `\n\n[删除 ${text.split(/\r?\n/).length - out.length} 行重复]`
    }

export default function Tool() {
  return <TextTool description='删除表格中重复的行。' fields={fields} transform={transform} />
}
