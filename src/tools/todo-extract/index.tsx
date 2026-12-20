import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/)
      const found = [] as any[]
      lines.forEach((line, i) => { const m = line.match(/(TODO|FIXME|HACK|NOTE|XXX)[:\s]*(.*)/i); if (m) found.push(`第${i + 1}行 [${m[1].toUpperCase()}] ${m[2]}`) })
      return found.length ? found.join('\n') : '未发现 TODO/FIXME 标记'
    }

export default function Tool() {
  return <TextTool description='从代码中提取 TODO、FIXME、HACK 标记。' fields={fields} transform={transform} />
}
