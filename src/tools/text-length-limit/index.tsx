import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'max', label: '字数上限', def: '140' },
  { key: 'mode', label: '超出处理', def: 'mark', options: [{"value":"mark","label":"标记超出"},{"value":"cut","label":"截断"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const max = Number(v.max)
      if (v.mode === 'cut') return text.slice(0, max)
      return text.length > max ? `${text.slice(0, max)}【超出 ${text.length - max} 字】` : `${text}（${text.length}/${max} 字）`
    }

export default function Tool() {
  return <TextTool description='按平台字数限制检查并截断文本。' fields={fields} transform={transform} />
}
