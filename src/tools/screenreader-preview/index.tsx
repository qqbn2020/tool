import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text
      .replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi, (_, n, t) => `\n[标题${n}] ${t.replace(/<[^>]+>/g, '')}\n`)
      .replace(/<img[^>]*alt=["']([^"']*)["'][^>]*>/gi, (_, a) => `[图片: ${a}]`)
      .replace(/<a[^>]*>(.*?)<\/a>/gi, (_, t) => `${t.replace(/<[^>]+>/g, '')} [链接]`)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ').trim()

export default function Tool() {
  return <TextTool description='粗略模拟页面被朗读时的文本流。' fields={fields} transform={transform} />
}
