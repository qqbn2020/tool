import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'color', label: '焦点色', def: '#2563eb' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `/* 键盘焦点（无障碍）*/\n:focus-visible {\n  outline: 3px solid ${v.color};\n  outline-offset: 2px;\n  border-radius: 4px;\n}\n\n/* 移除鼠标点击的默认轮廓，保留键盘焦点 */\n:focus:not(:focus-visible) {\n  outline: none;\n}`

export default function Tool() {
  return <TextTool description='生成可访问的键盘焦点样式 CSS。' fields={fields} transform={transform} />
}
