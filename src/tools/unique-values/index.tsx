import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const freq: Record<string, any> = {}
      for (const line of text.split(/\r?\n/).filter((x) => x.trim())) freq[line] = (freq[line] || 0) + 1
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}\t${k}`).join('\n') + `\n\n[唯一值 ${Object.keys(freq).length} 个]`
    }

export default function Tool() {
  return <TextTool description='列出数据中的唯一值及出现次数。' fields={fields} transform={transform} />
}
