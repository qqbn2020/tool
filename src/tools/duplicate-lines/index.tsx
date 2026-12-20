import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const freq: Record<string, any> = {}
      for (const line of text.split(/\r?\n/)) if (line.trim()) freq[line] = (freq[line] || 0) + 1
      const dup = Object.entries(freq).filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1])
      return dup.length ? dup.map(([l, c]) => `${c} 次\t${l}`).join('\n') : '没有重复的行'
    }

export default function Tool() {
  return <TextTool description='找出文本中重复出现的行及次数。' fields={fields} transform={transform} />
}
