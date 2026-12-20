import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
      if (/^1\d{10}$/.test(line.trim())) return `${line.slice(0, 3)}****${line.slice(7)} (手机号)`
      if (/@/.test(line)) { const [a, b] = line.split('@'); return `${a.slice(0, 2)}***@${b} (邮箱)` }
      if (/^\d{15,18}$/.test(line.trim())) return `${line.slice(0, 6)}********${line.slice(-4)} (证件号)`
      return line + ' (未识别)'
    }).join('\n')

export default function Tool() {
  return <TextTool description='把手机号与邮箱转成可公开显示的掩码。' fields={fields} transform={transform} />
}
