import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '目标长度', def: '20' },
  { key: 'ch', label: '填充字符', def: ' ' },
  { key: 'pos', label: '位置', def: 'right', options: [{"value":"right","label":"右侧"},{"value":"left","label":"左侧"},{"value":"both","label":"居中"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const n = Number(v.n), ch = v.ch[0] || ' ', need = Math.max(0, n - text.length)
      if (v.pos === 'left') return ch.repeat(need) + text
      if (v.pos === 'both') { const l = Math.floor(need / 2); return ch.repeat(l) + text + ch.repeat(need - l) }
      return text + ch.repeat(need)
    }

export default function Tool() {
  return <TextTool description='把文本补齐到指定长度，可左/右/居中。' fields={fields} transform={transform} />
}
