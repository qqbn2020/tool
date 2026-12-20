import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `总字符(含空格): ${text.length}\n不含空格: ${text.replace(/\s/g, '').length}\n中文字数: ${(text.match(/[\u4e00-\u9fa5]/g) || []).length}\n英文单词: ${(text.match(/[a-zA-Z]+/g) || []).length}\n行数: ${text.split(/\r?\n/).length}\n段落数: ${text.split(/\n\s*\n/).filter((x) => x.trim()).length}`

export default function Tool() {
  return <TextTool description='统计字数、字符数与段落数，辅助日更打卡。' fields={fields} transform={transform} />
}
