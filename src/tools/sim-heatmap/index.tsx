import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim()).slice(0, 12)
      const gram = (s) => { const g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g }
      const gs = lines.map(gram)
      const out = ['      ' + lines.map((_, i) => String(i + 1).padStart(5)).join('')]
      for (let i = 0; i < lines.length; i++) {
        let row = String(i + 1).padStart(5) + ' '
        for (let j = 0; j < lines.length; j++) {
          let hit = 0; for (const g of gs[i]) if (gs[j].has(g)) hit++
          const d = gs[i].size + gs[j].size ? 2 * hit / (gs[i].size + gs[j].size) : 1
          row += String(Math.round(d * 100)).padStart(5)
        }
        out.push(row)
      }
      return out.join('\n') + '\n\n(数值为相似度百分比，行号对应输入行)'
    }

export default function Tool() {
  return <TextTool description='计算多段文本两两相似度矩阵。' fields={fields} transform={transform} />
}
