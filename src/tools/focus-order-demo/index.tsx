import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const focusable = text.match(/<(a|button|input|select|textarea)\b[^>]*>/gi) || []
      return focusable.map((tag, i) => `${i + 1}. ${tag.slice(0, 100)}`).join('\n') || '未发现可聚焦元素\n\n提示: <a href>、<button>、<input> 等可聚焦；避免用 tabindex>0 打乱自然顺序。'
    }

export default function Tool() {
  return <TextTool description='列出可用键盘聚焦的 HTML 元素。' fields={fields} transform={transform} />
}
