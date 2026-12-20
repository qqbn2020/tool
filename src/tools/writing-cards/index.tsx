import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x).map((p, i) => `【卡片 ${String(i + 1).padStart(2, '0')}】\n${p}`).join('\n\n---\n\n')

export default function Tool() {
  return <TextTool description='把素材按空行切成卡片并编号。' fields={fields} transform={transform} />
}
