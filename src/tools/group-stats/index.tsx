import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'col', label: '分组列序号(从1)', def: '1' },
  { key: 'sep', label: '分隔符', def: ',' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const idx = Number(v.col) - 1, freq: Record<string, any> = {}
      for (const line of text.split(/\r?\n/).filter((x) => x.trim())) { const key = (line.split(v.sep)[idx] || '').trim(); freq[key] = (freq[key] || 0) + 1 }
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}\t${n}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='按某列分组并统计数量。' fields={fields} transform={transform} />
}
