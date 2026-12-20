import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'n', label: '生成数量', def: '10' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const a = ['人生', '加班', '早饭', 'Monday', 'WiFi', '老板', '减肥', '钱包']
      const b = ['就像', '是', '永远', '不该', '最好的', '最怕']
      const c = ['一场说走就走的旅行', '薛定谔的存在', '遥不可及的梦', '已在加载中', '一个美丽的误会', '需要勇气的决定']
      const out = [] as any[]
      for (let i = 0; i < Math.min(Number(v.n), 100); i++) out.push(`${a[Math.floor(Math.random()*a.length)]}${b[Math.floor(Math.random()*b.length)]}${c[Math.floor(Math.random()*c.length)]}。`)
      return out.join('\n')
    }

export default function Tool() {
  return <TextTool description='用模板拼接生成趣味短句。' fields={fields} transform={transform} />
}
