import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/)
      const blank = lines.filter((x) => !x.trim()).length
      const comment = lines.filter((x) => /^\s*(\/\/|\/\*|\*|#)/.test(x)).length
      return `总行数: ${lines.length}\n代码行: ${lines.length - blank - comment}\n空行: ${blank}\n注释行: ${comment}\n字符数: ${text.length}`
    }

export default function Tool() {
  return <TextTool description='统计代码的总行数、空行与注释行。' fields={fields} transform={transform} />
}
