import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const suspicious = { 'а': '拉丁 a', 'е': '拉丁 e', 'о': '拉丁 o', 'р': '拉丁 p', 'с': '拉丁 c', 'х': '拉丁 x', 'І': '拉丁 I', '0': '字母 O', '1': '字母 l', 'ｌ': '字母 l' }
      const found = [...text].map((c, i) => suspicious[c] ? `位置${i}: 「${c}」疑似${suspicious[c]}` : null).filter(Boolean)
      return found.length ? found.join('\n') : '未发现可疑同形字符'
    }

export default function Tool() {
  return <TextTool description='找出文本里易混淆的同形字符。' fields={fields} transform={transform} />
}
