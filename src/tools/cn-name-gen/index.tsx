import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '生成数量', def: '20' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const surnames = '王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾'.split('')
      const chars = '伟芳娜秀英敏静丽强磊军洋勇艳杰娟涛明超秀霞平刚桂英建华文辉力俊峰建华'.split('')
      const out = [] as any[]
      for (let i = 0; i < Math.min(Number(v.n), 200); i++) {
        const s = surnames[Math.floor(Math.random() * surnames.length)]
        out.push(s + (Math.random() > 0.3 ? chars[Math.floor(Math.random() * chars.length)] : '') + chars[Math.floor(Math.random() * chars.length)])
      }
      return out.join('  ')
    }

export default function Tool() {
  return <TextTool description='按姓氏与用字随机生成中文姓名。' fields={fields} transform={transform} />
}
