import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'cols', label: '列序号(如 3,1,2)', def: '1,2' },
  { key: 'sep', label: '分隔符', def: ',' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const idxs = v.cols.split(',').map((x) => Number(x.trim()) - 1).filter((x) => x >= 0)
      return text.split(/\r?\n/).map((line) => idxs.map((i) => (line.split(v.sep)[i] || '').trim()).join(v.sep)).join('\n')
    }

export default function Tool() {
  return <TextTool description='按指定列序号选择并重新排列表格列。' fields={fields} transform={transform} />
}
