import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => [...text].map((c) => { const code = c.charCodeAt(0); return code >= 97 && code <= 122 ? String.fromCharCode(code - 32) : c }).join('')

export default function Tool() {
  return <TextTool description='把小写字母转成小型大写 Unicode 字符。' fields={fields} transform={transform} />
}
