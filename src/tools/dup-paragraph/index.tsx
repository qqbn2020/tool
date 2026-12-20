import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const paras = text.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x)
      const freq: Record<string, any> = {}
      for (const p of paras) freq[p] = (freq[p] || 0) + 1
      const dup = Object.entries(freq).filter(([, c]) => c > 1)
      return dup.length ? dup.map(([p, c]) => `[${c}次] ${p.slice(0, 60)}`).join('\n\n') : '没有重复段落'
    }

export default function Tool() {
  return <TextTool description='找出文本中重复的段落。' fields={fields} transform={transform} />
}
