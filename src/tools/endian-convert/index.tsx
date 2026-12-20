import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      return text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
        const n = Number(line.trim())
        if (!Number.isFinite(n)) return `${line}: 非法数字`
        const bytes = [] as any[]
        let v = n >>> 0
        for (let i = 0; i < 4; i++) { bytes.push(v & 0xff); v = Math.floor(v / 256) }
        const be = [...bytes].reverse().map((b) => b.toString(16).padStart(2, '0')).join(' ')
        const le = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ')
        return `${line}: BE=${be}  LE=${le}`
      }).join('\n')
    }

export default function Tool() {
  return <TextTool description='查看数字的 big-endian 与 little-endian 字节。' fields={fields} transform={transform} notes='按 32 位整数演示大小端字节排列。' />
}
