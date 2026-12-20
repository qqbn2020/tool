import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const lines = text.split(/\r?\n/).filter((x) => x.includes(':'))
      const card = { name: '', org: '', title: '', tel: '', email: '' }
      for (const line of lines) { const [k, ...rest] = line.split(/[:：]/); const key = k.trim().toLowerCase(); const val = rest.join(':').trim(); if (/name|姓名/.test(key)) card.name = val; else if (/org|公司/.test(key)) card.org = val; else if (/title|职位/.test(key)) card.title = val; else if (/tel|电话|手机/.test(key)) card.tel = val; else if (/mail|邮箱/.test(key)) card.email = val }
      return `BEGIN:VCARD\nVERSION:3.0\nFN:${card.name}\nORG:${card.org}\nTITLE:${card.title}\nTEL:${card.tel}\nEMAIL:${card.email}\nEND:VCARD`
    }

export default function Tool() {
  return <TextTool description='按结构化格式整理名片信息并导出 vCard。' placeholder='姓名: 张三\n公司: XX科技\n职位: 工程师\n电话: 13800000000\n邮箱: a@b.com' fields={fields} transform={transform} />
}
