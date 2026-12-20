import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'mode', label: '方向', def: 'decode', options: [{"value":"decode","label":"转义→真实"},{"value":"encode","label":"真实→转义"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => v.mode === 'decode'
      ? text.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r').replace(/\\\\/g, '\\')
      : text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r')

export default function Tool() {
  return <TextTool description='在 \n \t 等转义字符与真实字符间互转。' fields={fields} transform={transform} />
}
