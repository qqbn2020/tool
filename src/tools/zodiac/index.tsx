import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

interface Sign {
  name: string
  start: [number, number]
  end: [number, number]
  element: string
  ruler: string
  trait: string
}

const SIGNS: Sign[] = [
  { name: '摩羯座', start: [12, 22], end: [1, 19], element: '土象', ruler: '土星', trait: '务实、耐力强、目标导向' },
  { name: '水瓶座', start: [1, 20], end: [2, 18], element: '风象', ruler: '天王星', trait: '独立、跳脱、重理念' },
  { name: '双鱼座', start: [2, 19], end: [3, 20], element: '水象', ruler: '海王星', trait: '共情、想象丰富、边界感弱' },
  { name: '白羊座', start: [3, 21], end: [4, 19], element: '火象', ruler: '火星', trait: '直接、行动快、爱开新局' },
  { name: '金牛座', start: [4, 20], end: [5, 20], element: '土象', ruler: '金星', trait: '稳定、重感官、慢热' },
  { name: '双子座', start: [5, 21], end: [6, 21], element: '风象', ruler: '水星', trait: '好问、信息量大、兴趣易转移' },
  { name: '巨蟹座', start: [6, 22], end: [7, 22], element: '水象', ruler: '月亮', trait: '护短、念旧、情绪细腻' },
  { name: '狮子座', start: [7, 23], end: [8, 22], element: '火象', ruler: '太阳', trait: '表达欲强、重面子、有担当' },
  { name: '处女座', start: [8, 23], end: [9, 22], element: '土象', ruler: '水星', trait: '细节控、标准高、爱优化' },
  { name: '天秤座', start: [9, 23], end: [10, 23], element: '风象', ruler: '金星', trait: '讲公平、审美好、选择困难' },
  { name: '天蝎座', start: [10, 24], end: [11, 22], element: '水象', ruler: '冥王星', trait: '专注、洞察深、界限分明' },
  { name: '射手座', start: [11, 23], end: [12, 21], element: '火象', ruler: '木星', trait: '爱自由、乐观、直球' },
]

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const signOf = (month: number, day: number): Sign => {
  const target = month * 100 + day
  for (const sign of SIGNS) {
    const start = sign.start[0] * 100 + sign.start[1]
    const end = sign.end[0] * 100 + sign.end[1]
    if (start > end) {
      if (target >= start || target <= end) return sign
    } else if (target >= start && target <= end) return sign
  }
  return SIGNS[0]
}

const pad = (value: number): string => String(value).padStart(2, '0')

const defaultBirthday = (): string => {
  const now = new Date()
  return `${now.getFullYear() - 30}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export default function ZodiacTool() {
  const [raw, setRaw] = useState(defaultBirthday())

  const out = useMemo(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
    if (!match) return { error: '请选择生日', rows: [] as [string, string][], sign: null as Sign | null }
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const date = new Date(Date.UTC(year, month - 1, day))
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return { error: '这个日期不存在', rows: [] as [string, string][], sign: null as Sign | null }
    const sign = signOf(month, day)
    const now = new Date()
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
    const age = Math.floor((todayUtc - date.getTime()) / 86400000 / 365.2425)
    let next = Date.UTC(now.getFullYear(), month - 1, day)
    if (next < todayUtc) next = Date.UTC(now.getFullYear() + 1, month - 1, day)
    const toBirthday = Math.round((next - todayUtc) / 86400000)
    const rows: [string, string][] = [
      ['生日', `${year} 年 ${month} 月 ${day} 日（${WEEKDAYS[date.getUTCDay()]}）`],
      ['星座', `${sign.name}（${sign.start[0]}/${sign.start[1]} – ${sign.end[0]}/${sign.end[1]}）`],
      ['属性 / 守护星', `${sign.element} · ${sign.ruler}`],
      ['性格关键词', sign.trait],
      ['生肖', `${ANIMALS[(year - 4) % 12]}（按农历春节为界，年初可能仍属上一年）`],
      ['干支纪年', `${STEMS[(year - 4) % 10]}${BRANCHES[(year - 4) % 12]}年`],
      ['周岁', `${age} 岁`],
      ['出生至今天数', `${Math.round((todayUtc - date.getTime()) / 86400000)} 天`],
      ['距下次生日', toBirthday === 0 ? '今天就是生日' : `${toBirthday} 天`],
    ]
    return { error: '', rows, sign }
  }, [raw])

  return (
    <ToolLayout title="星座与生肖" description="生日一填，星座、元素、守护星、生肖与干支一次算出来（生肖以春节为界，年初需留意）">
      <Panel title="生日">
        <Field label="出生日期" hint="按公历">
          <Input value={raw} onChange={setRaw} type="date" ariaLabel="出生日期" />
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <table className="data-table">
              <tbody>
                {out.rows.map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ width: 160 }}>{label}</td>
                    <td className="mono">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="十二星座区间">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 110 }}>星座</th>
                  <th style={{ width: 150 }}>日期</th>
                  <th style={{ width: 100 }}>元素</th>
                  <th style={{ width: 100 }}>守护星</th>
                  <th>关键词</th>
                </tr>
              </thead>
              <tbody>
                {SIGNS.map((sign) => (
                  <tr key={sign.name} style={sign.name === out.sign?.name ? { background: 'color-mix(in srgb, var(--accent) 10%, var(--surface))' } : undefined}>
                    <td>{sign.name}</td>
                    <td className="mono">{`${sign.start[0]}/${sign.start[1]} – ${sign.end[0]}/${sign.end[1]}`}</td>
                    <td>{sign.element}</td>
                    <td>{sign.ruler}</td>
                    <td className="faint">{sign.trait}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              星座按公历划分，边界日（如 3 月 21 日）不同资料可能差一天；生肖本质按农历年，这里用公历年近似，春节前出生会与长辈说的属相差一个。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
