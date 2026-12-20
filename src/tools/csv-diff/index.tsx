import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const [a = '', b = ''] = text.split(/^===$/m)
      const as = new Set(a.split(/\r?\n/).filter((x) => x.trim()))
      const bs = new Set(b.split(/\r?\n/).filter((x) => x.trim()))
      const removed = [...as].filter((x) => !bs.has(x)), added = [...bs].filter((x) => !as.has(x))
      return `A 独有(删除 ${removed.length}):\n${removed.join('\n')}\n\nB 独有(新增 ${added.length}):\n${added.join('\n')}`
    }

export default function Tool() {
  return <TextTool description='对比两份 CSV 找出增删的行。' placeholder='前半为CSV-A，用 === 分隔，后半为CSV-B…' fields={fields} transform={transform} />
}
