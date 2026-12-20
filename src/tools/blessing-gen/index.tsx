import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'festival', label: '节日', def: '新年', options: [{"value":"新年","label":"新年"},{"value":"春节","label":"春节"},{"value":"生日","label":"生日"},{"value":"中秋","label":"中秋"}] },
  { key: 'who', label: '称呼', def: '朋友' },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const tpl = {
        '新年': [`亲爱的${v.who}，新年快乐！愿你所愿皆成真，所行皆坦途。`, `祝${v.who}新年大吉，身体健康，万事如意！`],
        '春节': [`新春佳节，祝${v.who}阖家幸福，万事顺遂，岁岁平安！`, `给${v.who}拜年啦！祝你新年好运连连，笑口常开。`],
        '生日': [`祝${v.who}生日快乐！愿你永远年轻，永远热泪盈眶。`, ` happy birthday to ${v.who}！新的一岁，愿所有美好如约而至。`],
        '中秋': [`中秋佳节，祝${v.who}月圆人圆事事圆，花好灯好大家好！`, `亲爱的${v.who}，中秋快乐，阖家团圆，幸福美满。`],
      }
      return (tpl[v.festival] || tpl['新年']).join('\n\n')
    }

export default function Tool() {
  return <TextTool description='按节日与对象生成祝福语。' fields={fields} transform={transform} />
}
