import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.replace(/([\u4e00-\u9fa5])([a-zA-Z0-9])/g, '$1 $2').replace(/([a-zA-Z0-9])([\u4e00-\u9fa5])/g, '$1 $2')

export default function Tool() {
  return <TextTool description='在中英文之间自动加空格。' fields={fields} transform={transform} />
}
