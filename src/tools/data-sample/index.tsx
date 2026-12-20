import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '抽样数量', def: '10' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const copy = [...lines]
      for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]] }
      return copy.slice(0, Number(v.n)).join('\n') + `\n\n[从 ${lines.length} 行中抽取 ${Math.min(Number(v.n), lines.length)} 行]`
    }

export default function Tool() {
  return <TextTool description='从多行数据中随机抽样。' fields={fields} transform={transform} />
}
