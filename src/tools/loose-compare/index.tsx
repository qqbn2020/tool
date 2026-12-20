import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const [a = '', b = ''] = text.split(/\r?\n/)
      const norm = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
      return `原文A: ${a}\n原文B: ${b}\n标准化后相同: ${norm(a) === norm(b) ? '是 ✓' : '否'}\n标准化A: ${norm(a)}\n标准化B: ${norm(b)}`
    }

export default function Tool() {
  return <TextTool description='忽略大小写、空格与标点的文本对比。' fields={fields} transform={transform} />
}
