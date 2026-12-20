import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'mode', label: '类型', def: 'super', options: [{"value":"super","label":"上标"},{"value":"sub","label":"下标"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const sup = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ' }
      const sub = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' }
      const map = v.mode === 'super' ? sup : sub
      return [...text].map((c) => map[c] || c).join('')
    }

export default function Tool() {
  return <TextTool description='把文字转成上标或下标形式。' fields={fields} transform={transform} />
}
