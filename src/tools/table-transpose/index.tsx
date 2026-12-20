import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'sep', label: '分隔符', def: ',' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const rows = text.split(/\r?\n/).filter((x) => x.trim()).map((x) => x.split(v.sep))
      if (!rows.length) return ''
      const cols = Math.max(...rows.map((r) => r.length))
      const out = [] as any[]
      for (let c = 0; c < cols; c++) out.push(rows.map((r) => (r[c] || '').trim()).join(v.sep))
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='把表格的行列互换。' fields={fields} transform={transform} />
}
