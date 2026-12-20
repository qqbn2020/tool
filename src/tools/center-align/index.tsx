import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'w', label: '宽度', def: '40' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const w = Number(v.w)
      return text.split(/\r?\n/).map((line) => {
        const pad = Math.max(0, Math.floor((w - line.length) / 2))
        return ' '.repeat(pad) + line
      }).join('\n')
    }

export default function Tool() {
  return <TextTool description='把每行文字按指定宽度居中。' fields={fields} transform={transform} />
}
