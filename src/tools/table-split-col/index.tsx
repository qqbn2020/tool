import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'col', label: '列序号(从1)', def: '2' },
  { key: 'sep', label: '列分隔符', def: ',' },
  { key: 'split', label: '拆分符', def: ' ' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const idx = Number(v.col) - 1
      return text.split(/\r?\n/).map((line) => {
        const cells = line.split(v.sep)
        if (cells[idx] !== undefined) cells.splice(idx, 1, ...cells[idx].split(v.split).map((x) => x.trim()))
        return cells.join(v.sep)
      }).join('\n')
    }

export default function Tool() {
  return <TextTool description='按分隔符把某列拆成多列。' fields={fields} transform={transform} />
}
