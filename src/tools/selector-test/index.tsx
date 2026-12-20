import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const sels = text.split(/\r?\n/).filter((x) => x.trim())
      return sels.map((s) => {
        const notes = [] as any[]
        if (s.startsWith('#')) notes.push('ID 选择器')
        else if (s.startsWith('.')) notes.push('类选择器')
        else notes.push('元素选择器')
        if (s.includes(':')) notes.push('含伪类/伪元素: ' + (s.match(/::?[\w-]+/g) || []).join(','))
        if (s.includes('>')) notes.push('子元素选择器')
        if (s.includes(' ')) notes.push('后代选择器')
        const valid = /^[^{}]+$/.test(s)
        return `${s.trim()} → ${notes.join('；')} | ${valid ? '语法基本有效' : '含非法字符'}`
      }).join('\n')
    }

export default function Tool() {
  return <TextTool description='检验选择器语法并说明含义。' fields={fields} transform={transform} />
}
