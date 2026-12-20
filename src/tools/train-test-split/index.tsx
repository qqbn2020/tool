import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'ratio', label: '训练集比例(%)', def: '80' },
  { key: 'seed', label: '随机种子', def: '42' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      let seed = Number(v.seed) || 42
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const shuffled = [...lines].sort(() => rnd() - 0.5)
      const n = Math.floor(shuffled.length * (Number(v.ratio) || 80) / 100)
      return `===== 训练集 (${n}) =====\n${shuffled.slice(0, n).join('\n')}\n\n===== 测试集 (${shuffled.length - n}) =====\n${shuffled.slice(n).join('\n')}`
    }

export default function Tool() {
  return <TextTool description='按比例把数据集切分为训练集与测试集。' fields={fields} transform={transform} />
}
