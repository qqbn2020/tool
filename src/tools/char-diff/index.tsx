import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'
import { pct } from '../../shared/runtime/lib'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const [a = '', b = ''] = text.split(/\r?\n/)
      const n = Math.max(a.length, b.length)
      let same = 0
      for (let i = 0; i < n; i++) if (a[i] === b[i]) same++
      return `文本A长度: ${a.length}\n文本B长度: ${b.length}\n相同字符: ${same}\n相似度: ${pct(n ? same / n : 1, 2)}\n\n差异位置:\n` +
        Array.from({ length: n }, (_, i) => i).filter((i) => a[i] !== b[i]).slice(0, 50).map((i) => `  位置${i}: A=${JSON.stringify(a[i] || '')} B=${JSON.stringify(b[i] || '')}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='逐字符对比两段文本的异同。' placeholder='第一行是文本A，第二行是文本B…' fields={fields} transform={transform} />
}
