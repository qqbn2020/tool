import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const issues = [] as any[]
      if (/[，。！？][，。！？]/.test(text)) issues.push('存在连续重复标点')
      if (/[\u4e00-\u9fa5][a-zA-Z]/.test(text)) issues.push('中文与英文之间建议加空格')
      if (/ {2,}/.test(text)) issues.push('存在连续空格')
      if (/,,/.test(text)) issues.push('英文逗号重复')
      if (!/[。！？.!?]$/.test(text.trim())) issues.push('结尾缺少句号')
      return issues.length ? issues.map((x, i) => `${i + 1}. ${x}`).join('\n') : '未发现常见标点问题 ✓'
    }

export default function Tool() {
  return <TextTool description='检查常见标点与格式问题。' fields={fields} transform={transform} />
}
