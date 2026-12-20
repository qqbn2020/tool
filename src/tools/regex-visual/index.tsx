import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const re = text.trim()
      const tokens = [] as any[]
      const map = { '\\d': '数字', '\\w': '单词字符', '\\s': '空白', '.': '任意字符', '^': '开头', '$': '结尾', '*': '0次或多次', '+': '1次或多次', '?': '0或1次', '|': '或' }
      let buf = ''
      for (let i = 0; i < re.length; i++) {
        const c = re[i]
        if (c === '\\' && i + 1 < re.length) { tokens.push(`\\${re[i + 1]} → ${map['\\' + re[i + 1]] || '转义 ' + re[i + 1]}`); i++; continue }
        if (map[c]) { if (buf) { tokens.push(`「${buf}」字面量`); buf = '' } tokens.push(`${c} → ${map[c]}`) }
        else if (c === '[') { const end = re.indexOf(']', i); tokens.push(`[${re.slice(i + 1, end)}] → 字符集合`); i = end }
        else if (c === '(') { tokens.push('( → 分组开始') }
        else if (c === ')') { tokens.push(') → 分组结束') }
        else buf += c
      }
      if (buf) tokens.push(`「${buf}」字面量`)
      return tokens.map((t, i) => `${i + 1}. ${t}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='把正则表达式拆解成可读的说明。' fields={fields} transform={transform} />
}
