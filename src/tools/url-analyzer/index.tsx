import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      try {
        const u = new URL(text.trim())
        const params = [...u.searchParams.entries()].map(([k, v]) => `  ${k} = ${v}`).join('\n') || '  (无)'
        return `协议: ${u.protocol}\n主机: ${u.host}\n域名: ${u.hostname}\n端口: ${u.port || '(默认)'}\n路径: ${u.pathname}\n查询参数:\n${params}\n锚点: ${u.hash || '(无)'}`
      } catch { return 'URL 格式不合法' }
    }

export default function Tool() {
  return <TextTool description='拆解 URL 的协议、域名、路径、参数等。' fields={fields} transform={transform} />
}
