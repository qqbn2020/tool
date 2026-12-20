import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => '\uFEFF' + text + '\n\n[已在开头添加 UTF-8 BOM (U+FEFF)]'

export default function Tool() {
  return <TextTool description='为 CSV 内容添加 UTF-8 BOM，避免 Excel 打开乱码。' fields={fields} transform={transform} />
}
