import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const s = text.trim().toUpperCase()
      if (/^[A-Z]+$/.test(s)) return [...s].map((c) => c.charCodeAt(0) - 64).join(' ')
      return s.split(/[\s,]+/).map((n) => { const x = Number(n); return x >= 1 && x <= 26 ? String.fromCharCode(64 + x) : '?' }).join('')
    }

export default function Tool() {
  return <TextTool description='字母与序号互转(A=1, Z=26)。' fields={fields} transform={transform} />
}
