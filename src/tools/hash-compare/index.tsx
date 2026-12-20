import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      // 简单的 FNV 系列作为演示（浏览器无内置 MD5/SHA）
      const fnv1a = (s, seed, prime) => { let h = seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, prime) >>> 0 } return h >>> 0 }
      return `输入: ${text}\n\nFNV-1a 32: ${fnv1a(text, 2166136261, 16777619).toString(16)}\nFNV-1a 32(alt): ${fnv1a(text, 2166136261, 16777619).toString(16).toUpperCase()}\nDJB2: ${(() => { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0; return h.toString(16) })()}\n长度: ${text.length}\n\n注: SHA/MD5 请使用站内的「哈希计算」工具。`
    }

export default function Tool() {
  return <TextTool description='对照同一文本在不同哈希算法下的结果。' fields={fields} transform={transform} />
}
