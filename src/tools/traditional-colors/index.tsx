import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const colors = { '朱红': '#FF4C00', '胭脂': '#9D2933', '绛紫': '#8C4356', '秋香': '#D9B611', '藤黄': '#FFB61E', '竹青': '#789262', '松花': '#BCE672', '天青': '#2E5C6E', '靛蓝': '#177CB0', '月白': '#D6ECF0', '象牙': '#FFFFF0', '玄色': '#622A1D' }
      const q = text.trim()
      if (!q) return Object.entries(colors).map(([n, c]) => `${n}\t${c}`).join('\n')
      return q.split(/[\s,]+/).map((n) => `${n}\t${colors[n] || '未收录'}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='查询常见中国传统色的色值。' fields={fields} transform={transform} />
}
