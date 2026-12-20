import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './age.module.css'

const ZODIAC_BOUNDS: [number, number, string][] = [
  [1, 20, '水瓶座'], [2, 19, '双鱼座'], [3, 21, '白羊座'], [4, 20, '金牛座'],
  [5, 21, '双子座'], [6, 22, '巨蟹座'], [7, 23, '狮子座'], [8, 23, '处女座'],
  [9, 23, '天秤座'], [10, 24, '天蝎座'], [11, 23, '射手座'], [12, 22, '摩羯座'],
]

const ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
const WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

function toDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function diffDays(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86400000)
}

function zodiacOf(month: number, day: number): string {
  let result = '摩羯座'
  for (const [fromMonth, fromDay, name] of ZODIAC_BOUNDS) {
    if (month > fromMonth || (month === fromMonth && day >= fromDay)) result = name
  }
  return result
}

export default function AgeTool() {
  const today = new Date()
  const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const [birth, setBirth] = useState('1992-06-15')
  const [reference, setReference] = useState(todayText)
  const toast = useToast()

  const { rows, error } = useMemo(() => {
    const birthDate = toDate(birth)
    const refDate = toDate(reference)
    if (!birthDate || !refDate) return { rows: [] as [string, string][], error: '请选择合法的日期' }
    if (birthDate > refDate) return { rows: [], error: '出生日期不能晚于参考日期' }

    let years = refDate.getFullYear() - birthDate.getFullYear()
    let months = refDate.getMonth() - birthDate.getMonth()
    let days = refDate.getDate() - birthDate.getDate()
    if (days < 0) {
      months -= 1
      const previousMonthLast = new Date(refDate.getFullYear(), refDate.getMonth(), 0).getDate()
      days += previousMonthLast
    }
    if (months < 0) {
      years -= 1
      months += 12
    }

    const totalDays = diffDays(birthDate, refDate)
    const lunarYears = refDate.getFullYear() - birthDate.getFullYear() + 1

    const nextBirthday = new Date(refDate.getFullYear(), birthDate.getMonth(), birthDate.getDate())
    if (nextBirthday < startOfDay(refDate)) nextBirthday.setFullYear(refDate.getFullYear() + 1)
    const daysToBirthday = diffDays(refDate, nextBirthday)

    const animal = ANIMALS[((birthDate.getFullYear() - 4) % 12 + 12) % 12]
    const leap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

    const list: [string, string][] = [
      ['周岁', `${years} 岁 ${months} 个月 ${days} 天`],
      ['虚岁', `${lunarYears} 岁`],
      ['总天数', `${totalDays.toLocaleString('en-US')} 天`],
      ['总周数', `${Math.floor(totalDays / 7).toLocaleString('en-US')} 周余 ${totalDays % 7} 天`],
      ['出生当天', `${WEEK[birthDate.getDay()]}${leap(birthDate.getFullYear()) ? '（闰年）' : ''}`],
      ['星座', zodiacOf(birthDate.getMonth() + 1, birthDate.getDate())],
      ['生肖', animal],
      [
        '下次生日',
        daysToBirthday === 0
          ? '就是今天 🎂'
          : `${nextBirthday.getFullYear()}-${String(nextBirthday.getMonth() + 1).padStart(2, '0')}-${String(nextBirthday.getDate()).padStart(2, '0')}（${daysToBirthday} 天后，${WEEK[nextBirthday.getDay()]}）`,
      ],
      ['距 1 万天', totalDays >= 10000 ? '已过 1 万天' : `${10000 - totalDays} 天后`],
    ]
    return { rows: list, error: '' }
  }, [birth, reference])

  const plain = rows.map(([label, value]) => `${label}：${value}`).join('\n')

  return (
    <ToolLayout
      title="年龄与生日计算"
      description="精确到天的周岁、虚岁与总天数，顺带查星座生肖和下次生日还有几天"
    >
      <Panel
        title="日期"
        action={
          <Button variant="ghost" onClick={() => setReference(todayText)}>
            参考日期设为今天
          </Button>
        }
      >
        <div className={styles.fields}>
          <Field label="出生日期">
            <Input value={birth} onChange={setBirth} type="date" ariaLabel="出生日期" />
          </Field>
          <Field label="参考日期" hint="默认今天，可改成任意日期做测算">
            <Input value={reference} onChange={setReference} type="date" ariaLabel="参考日期" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!plain}
            onClick={async () => {
              if (await copyText(plain)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.rows}>
            {rows.map(([label, value]) => (
              <div key={label} className={styles.row}>
                <span className={styles.label}>{label}</span>
                <span className={styles.value}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
