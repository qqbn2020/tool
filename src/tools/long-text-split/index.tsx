import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '每章字数', def: '2000' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const n = Number(v.n) || 2000
      const parts = [] as any[]; for (let i = 0; i < text.length; i += n) parts.push(text.slice(i, i + n))
      return parts.map((p, i) => `===== 第 ${i + 1} 章 =====\n${p}`).join('\n\n')
    }

export default function Tool() {
  return <TextTool description='按字数把长文切成多个章节。' fields={fields} transform={transform} />
}
