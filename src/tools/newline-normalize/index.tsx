import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'target', label: '目标换行符', def: 'lf', options: [{"value":"lf","label":"LF (Unix)"},{"value":"crlf","label":"CRLF (Windows)"},{"value":"cr","label":"CR (Mac)"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lf = text.replace(/\r\n|\r|\n/g, '\n')
      return v.target === 'crlf' ? lf.replace(/\n/g, '\r\n') : v.target === 'cr' ? lf.replace(/\n/g, '\r') : lf
    }

export default function Tool() {
  return <TextTool description='统一 CRLF / LF / CR 换行符。' fields={fields} transform={transform} />
}
