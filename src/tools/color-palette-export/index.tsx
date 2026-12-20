import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'fmt', label: '格式', def: 'css', options: [{"value":"css","label":"CSS 变量"},{"value":"json","label":"JSON"},{"value":"scss","label":"SCSS"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const colors = text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x).map((x, i) => [i, x])
      if (v.fmt === 'json') return JSON.stringify(colors.map(([i, c]) => ({ name: 'color' + i, value: c })), null, 2)
      if (v.fmt === 'scss') return colors.map(([i, c]) => `$color-${i}: ${c};`).join('\n')
      return ':root {\n' + colors.map(([i, c]) => `  --color-${i}: ${c};`).join('\n') + '\n}'
    }

export default function Tool() {
  return <TextTool description='把一组颜色导出为 CSS 变量、JSON 等格式。' placeholder='每行一个颜色，如 #FF0000' fields={fields} transform={transform} />
}
