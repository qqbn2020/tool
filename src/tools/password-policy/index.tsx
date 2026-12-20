import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'min', label: '最小长度', def: '8' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const p = text, min = Number(v.min)
      const rules = [
        [`长度 ≥ ${min}`, p.length >= min],
        ['含小写字母', /[a-z]/.test(p)],
        ['含大写字母', /[A-Z]/.test(p)],
        ['含数字', /\d/.test(p)],
        ['含特殊字符', /[^a-zA-Z0-9]/.test(p)],
        ['无连续重复', !/(.)\1{2,}/.test(p)],
      ]
      const passed = rules.filter(([, ok]) => ok).length
      return rules.map(([name, ok]) => `${ok ? '✓' : '✗'} ${name}`).join('\n') + `\n\n通过 ${passed}/${rules.length} 项，强度: ${passed >= 6 ? '强' : passed >= 4 ? '中' : '弱'}`
    }

export default function Tool() {
  return <TextTool description='按自定义规则检查密码强度。' fields={fields} transform={transform} />
}
