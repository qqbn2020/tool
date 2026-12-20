import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '提取个数', def: '20' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const words = text.toLowerCase().match(/[a-z\u4e00-\u9fa5]{2,}/g) || []
      const stop = new Set(['的', '了', '是', '在', '和', 'the', 'and', 'for', 'with', 'this', 'that'])
      const freq: Record<string, any> = {}
      for (const w of words) if (!stop.has(w)) freq[w] = (freq[w] || 0) + 1
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, Number(v.n) || 20).map(([w, c]) => `${w}\t${c}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='按词频提取文本中的高频词。' fields={fields} transform={transform} />
}
