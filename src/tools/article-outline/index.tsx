import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).map((line) => {
      const m = line.match(/^(#{1,6})\s+(.+)$/)
      if (m) return '  '.repeat(m[1].length - 1) + '- ' + m[2]
      return null
    }).filter(Boolean).join('\n') || '未发现 Markdown 标题（用 # 开头）'

export default function Tool() {
  return <TextTool description='从文章标题行提取大纲结构。' fields={fields} transform={transform} />
}
