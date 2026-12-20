import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const bad = [] as any[]
      for (let i = 1; i < lines.length; i++) if (lines[i].trim()[0] !== lines[i - 1].trim().slice(-1)) bad.push(`第${i + 1}行「${lines[i]}」未接上`)
      return bad.length ? bad.join('\n') : `共 ${lines.length} 行，全部首尾相接 ✓`
    }

export default function Tool() {
  return <TextTool description='检查多行词语是否首尾字相接。' fields={fields} transform={transform} />
}
