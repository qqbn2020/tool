import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      return text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
        let total = 0, m
        const re = /(\d+(?:\.\d+)?)\s*(d|h|m|s|天|小时|分|秒)/g
        while ((m = re.exec(line))) {
          const n = Number(m[1]), u = m[2]
          total += u.startsWith('d') || u === '天' ? n * 86400 : u.startsWith('h') || u === '小时' ? n * 3600 : u.startsWith('m') || u === '分' ? n * 60 : n
        }
        return `${line.trim()} → ${total} 秒 (${(total / 60).toFixed(2)} 分)`
      }).join('\n')
    }

export default function Tool() {
  return <TextTool description='解析 "1h30m" 之类时长为秒数。' fields={fields} transform={transform} />
}
