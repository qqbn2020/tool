import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const imgs = text.match(/<img\b[^>]*>/gi) || []
      const missing = imgs.filter((tag) => !/\balt\s*=/.test(tag))
      return `检测到 ${imgs.length} 个 <img> 标签\n缺少 alt: ${missing.length} 个\n\n${missing.length ? missing.slice(0, 20).join('\n') : '全部图片都有 alt 属性 ✓'}\n\n提示: 装饰性图片用 alt="" ，信息性图片用简洁描述。`
    }

export default function Tool() {
  return <TextTool description='检查 HTML 中图片是否缺少 alt 属性。' fields={fields} transform={transform} />
}
