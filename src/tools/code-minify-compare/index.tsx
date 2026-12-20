import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'
import { pct } from '../../shared/runtime/lib'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const min = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim()
      return `压缩前: ${text.length} 字符 ${text.split(/\r?\n/).length} 行\n压缩后: ${min.length} 字符\n节省: ${pct(text.length ? 1 - min.length / text.length : 0, 2)}\n\n[压缩后代码]\n${min}`
    }

export default function Tool() {
  return <TextTool description='对比代码压缩前后的体积。' fields={fields} transform={transform} />
}
