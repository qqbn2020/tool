import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'brand', label: '品牌/产品名', def: 'XX' },
  { key: 'n', label: '生成数量', def: '10' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const tpl = ['{b}，让生活更美好', '选择{b}，选择品质', '{b}——你的不二之选', '因为{b}，所以不同', '{b}，每一次超越', '专注{b}二十年', '{b}，为热爱而生', '一用{b}，便知不同', '{b}， redefine 可能', '好品质，认准{b}']
      return tpl.slice(0, Math.min(Number(v.n), tpl.length)).map((t, i) => `${i + 1}. ${t.replace(/{b}/g, v.brand)}`).join('\n')
    }

export default function Tool() {
  return <TextTool description='按模板生成广告语文案。' fields={fields} transform={transform} />
}
