import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'sep', label: '分隔符', def: ',' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const rows = text.split(/\r?\n/).filter((x) => x.trim()).map((x) => x.split(v.sep).map((c) => c.trim()))
      if (!rows.length) return ''
      const cols = Math.max(...rows.map((r) => r.length))
      const pad = (r) => { const c = [...r]; while (c.length < cols) c.push(''); return '| ' + c.join(' | ') + ' |' }
      return [pad(rows[0]), '|' + Array(cols).fill('---').join('|') + '|', ...rows.slice(1).map(pad)].join('\n')
    }

export default function Tool() {
  return <TextTool description='按分隔符把文本转成 Markdown 表格。' fields={fields} transform={transform} />
}
