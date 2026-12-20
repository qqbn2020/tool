import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const ips = text.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g) || []
      const codes = text.match(/\b[1-5]\d{2}\b/g) || []
      const times = text.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/g) || []
      return `IP 地址 (${ips.length}):\n${[...new Set(ips)].slice(0, 30).join('\n')}\n\n状态码 (${codes.length}):\n${Object.entries(codes.reduce((a, c) => (a[c] = (a[c] || 0) + 1, a), {})).map(([c, n]) => `${c}: ${n}`).join('\n')}\n\n时间戳: ${times.length} 个`
    }

export default function Tool() {
  return <TextTool description='从日志中提取 IP、时间、状态码等信息。' fields={fields} transform={transform} />
}
