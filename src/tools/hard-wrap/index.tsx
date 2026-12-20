import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '每行字数', def: '40' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const n = Number(v.n) || 40, out = [] as any[]
      for (const line of text.split(/\r?\n/)) {
        for (let i = 0; i < line.length; i += n) out.push(line.slice(i, i + n))
      }
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='按指定字符数强制折行。' fields={fields} transform={transform} />
}
