import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'sep', label: '列分隔符', def: ',' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const header = lines[0] ? lines[0].split(v.sep) : []
      return [header.concat(['年', '月', '日', '季度', '星期']).join(v.sep), ...lines.slice(1).map((line) => {
        const cells = line.split(v.sep)
        const m = line.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
        if (!m) return line + v.sep + ',,,,'
        const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
        const wd = ['日', '一', '二', '三', '四', '五', '六'][new Date(y, mo - 1, d).getDay()]
        return cells.join(v.sep) + v.sep + [y, mo, d, 'Q' + Math.ceil(mo / 3), wd].join(v.sep)
      })].join('\n')
    }

export default function Tool() {
  return <TextTool description='把日期拆成年、月、日、季度等列。' fields={fields} transform={transform} />
}
