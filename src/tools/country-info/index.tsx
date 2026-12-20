import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const db = { '中国': ['北京', 'CNY', 'UTC+8'], '日本': ['东京', 'JPY', 'UTC+9'], '美国': ['华盛顿', 'USD', 'UTC-5~8'], '英国': ['伦敦', 'GBP', 'UTC+0'], '法国': ['巴黎', 'EUR', 'UTC+1'], '德国': ['柏林', 'EUR', 'UTC+1'], '韩国': ['首尔', 'KRW', 'UTC+9'], '新加坡': ['新加坡', 'SGD', 'UTC+8'], '印度': ['新德里', 'INR', 'UTC+5:30'], '澳大利亚': ['堪培拉', 'AUD', 'UTC+10'] }
      const q = text.trim()
      if (!q) return '国家/地区\t首都\t货币\t时区\n' + Object.entries(db).map(([n, v]) => `${n}\t${v.join('\t')}`).join('\n')
      return q.split(/[\s,]+/).map((n) => db[n] ? `${n}\t${db[n].join('\t')}` : `${n}\t未收录`).join('\n')
    }

export default function Tool() {
  return <TextTool description='查询常见国家与地区的首都、货币、时区。' fields={fields} transform={transform} />
}
