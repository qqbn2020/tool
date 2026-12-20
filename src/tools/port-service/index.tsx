import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const map = { 20: 'FTP-DATA', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 3306: 'MySQL', 3389: 'RDP', 5432: 'PostgreSQL', 6379: 'Redis', 8080: 'HTTP-Alt', 27017: 'MongoDB' }
      const q = text.trim()
      if (!q) return Object.entries(map).map(([p, s]) => `${p}\t${s}`).join('\n')
      return q.split(/[\s,]+/).map((n) => `${n}\t${map[n] || '未知服务'}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='查询常见端口号对应的服务。' fields={fields} transform={transform} />
}
