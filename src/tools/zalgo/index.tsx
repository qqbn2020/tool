import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'level', label: '强度', def: '1', options: [{"value":"0","label":"轻微"},{"value":"1","label":"中等"},{"value":"2","label":"强烈"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const n = Number(v.level) + 1
      const top = ['̷', '̸', '͜', '̡', '̢', '͟'], bot = ['̴', '̵', '̶', '͝', '͞']
      return [...text].map((c) => { let s = c; for (let i = 0; i < n; i++) { s += top[Math.floor(Math.random() * top.length)]; s += bot[Math.floor(Math.random() * bot.length)] } return s }).join('')
    }

export default function Tool() {
  return <TextTool description='给文字加上扭曲的变音符号。' fields={fields} transform={transform} />
}
