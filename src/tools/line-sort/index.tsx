import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'mode', label: '排序方式', def: 'asc', options: [{"value":"asc","label":"升序"},{"value":"desc","label":"降序"},{"value":"len","label":"按长度"},{"value":"random","label":"随机"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      let lines = text.split(/\r?\n/).filter((x) => x.length > 0)
      if (v.mode === 'len') lines.sort((a, b) => a.length - b.length)
      else if (v.mode === 'random') lines.sort(() => Math.random() - 0.5)
      else lines.sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }))
      if (v.mode === 'desc') lines.reverse()
      return lines.join('\n')
    }

export default function Tool() {
  return <TextTool description='对文本各行按字母、数字、长度或倒序排序。' placeholder='每行一条内容…' fields={fields} transform={transform} />
}
