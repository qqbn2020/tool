import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '每行字数', def: '40' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const n = Number(v.n) || 40
      const words = text.replace(/\s+/g, ' ').trim().split(' ')
      const out = [] as any[]; let cur = ''
      for (const w of words) { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w } else cur = (cur + ' ' + w).trim() }
      if (cur) out.push(cur)
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='按目标宽度重排段落文字。' fields={fields} transform={transform} />
}
