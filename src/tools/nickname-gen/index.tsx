import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '生成数量', def: '20' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const a = ['温柔的', '沉默的', '快乐的', '孤独的', '闪耀的', '遥远的', 'quiet', '深夜的', '微笑的', '追风的']
      const b = ['旅人', '星星', '猫咪', '风', '月亮', '小鹿', '少年', '云端', '海洋', '诗人']
      const out = [] as any[]
      for (let i = 0; i < Math.min(Number(v.n), 200); i++) out.push(a[Math.floor(Math.random() * a.length)] + b[Math.floor(Math.random() * b.length)])
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='组合形容词与名词生成网名。' fields={fields} transform={transform} />
}
