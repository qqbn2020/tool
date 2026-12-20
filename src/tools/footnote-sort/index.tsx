import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const map = {}, out = text.replace(/\[(\d+)\]/g, (_, n) => { if (!map[n]) map[n] = Object.keys(map).length + 1; return `[${map[n]}]` })
      return out + '\n\n[重编号映射]\n' + Object.entries(map).map(([a, b]) => `${a} → ${b}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='重新编号文中的脚注引用。' fields={fields} transform={transform} />
}
