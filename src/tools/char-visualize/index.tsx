import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '显示前 N 个', def: '30' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const freq: Record<string, any> = {}
      for (const c of text.replace(/\s/g, '')) freq[c] = (freq[c] || 0) + 1
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, Number(v.n) || 30)
      const max = top.length ? top[0][1] : 1
      return top.map(([c, n]) => `${c} │${'█'.repeat(Math.max(1, Math.round(n / max * 30)))} ${n}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='用柱状图展示各字符出现频率。' fields={fields} transform={transform} />
}
