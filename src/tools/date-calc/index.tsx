import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented, Select } from '../../shared/components/Controls'
import styles from './date-calc.module.css'

type Mode = 'diff' | 'offset' | 'age'
type OffsetUnit = 'day' | 'week' | 'month' | 'year' | 'workday'

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']

const dayMs = 86400000

function todayISO(): string {
  const now = new Date()
  return toISO(now)
}

function toISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

/** 用 UTC 构造来规避夏令时导致的天数误差 */
function dayIndex(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs)
}

function weekday(date: Date): string {
  return WEEKDAYS[date.getDay()]
}

function countWorkdays(start: Date, end: Date): number {
  const from = Math.min(dayIndex(start), dayIndex(end))
  const to = Math.max(dayIndex(start), dayIndex(end))
  let count = 0
  for (let index = from; index <= to; index++) {
    const day = new Date(index * dayMs).getUTCDay()
    if (day !== 0 && day !== 6) count++
  }
  return count
}

function addMonths(date: Date, months: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(date.getDate(), lastDay))
  return target
}

function addWorkdays(date: Date, days: number): Date {
  const step = days >= 0 ? 1 : -1
  let remaining = Math.abs(days)
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  while (remaining > 0) {
    result.setDate(result.getDate() + step)
    const day = result.getDay()
    if (day !== 0 && day !== 6) remaining--
  }
  return result
}

function fullYears(birth: Date, now: Date): number {
  let years = now.getFullYear() - birth.getFullYear()
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())
  if (beforeBirthday) years--
  return years
}

function constellation(month: number, day: number): string {
  const edges: [number, number, string][] = [
    [1, 20, '水瓶座'], [2, 19, '双鱼座'], [3, 21, '白羊座'], [4, 20, '金牛座'],
    [5, 21, '双子座'], [6, 22, '巨蟹座'], [7, 23, '狮子座'], [8, 23, '处女座'],
    [9, 23, '天秤座'], [10, 24, '天蝎座'], [11, 23, '射手座'], [12, 22, '摩羯座'],
  ]
  for (let index = 0; index < edges.length - 1; index++) {
    const [edgeMonth, edgeDay] = edges[index]
    if (month < edgeMonth || (month === edgeMonth && day < edgeDay)) {
      return index === 0 ? '摩羯座' : edges[index - 1][2]
    }
  }
  return '摩羯座'
}

function formatCN(date: Date): string {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 ${weekday(date)}`
}

export default function DateCalcTool() {
  const [mode, setMode] = useState<Mode>('diff')
  const [start, setStart] = useState(todayISO())
  const [end, setEnd] = useState(todayISO())

  const [base, setBase] = useState(todayISO())
  const [amount, setAmount] = useState('30')
  const [unit, setUnit] = useState<OffsetUnit>('day')

  const [birth, setBirth] = useState('1992-08-17')

  const diffResult = useMemo(() => {
    const startDate = parseDate(start)
    const endDate = parseDate(end)
    if (!startDate || !endDate) return null
    const days = Math.abs(dayIndex(endDate) - dayIndex(startDate))
    const startFirst = dayIndex(startDate) <= dayIndex(endDate)
    const from = startFirst ? startDate : endDate
    const to = startFirst ? endDate : startDate
    let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth())
    if (to.getDate() < from.getDate()) months--
    const years = fullYears(from, to)
    return {
      days,
      inclusive: days + 1,
      weeks: Math.floor(days / 7),
      restDays: days % 7,
      workdays: countWorkdays(from, to),
      months,
      years,
      from,
      to,
    }
  }, [start, end])

  const offsetResult = useMemo(() => {
    const baseDate = parseDate(base)
    const delta = Number(amount)
    if (!baseDate || !Number.isFinite(delta) || !Number.isInteger(delta)) return null
    let result: Date
    switch (unit) {
      case 'week':
        result = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + delta * 7)
        break
      case 'month':
        result = addMonths(baseDate, delta)
        break
      case 'year':
        result = addMonths(baseDate, delta * 12)
        break
      case 'workday':
        result = addWorkdays(baseDate, delta)
        break
      default:
        result = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + delta)
    }
    return { result, delta, baseDate }
  }, [base, amount, unit])

  const ageResult = useMemo(() => {
    const birthDate = parseDate(birth)
    if (!birthDate) return null
    const now = new Date()
    const years = fullYears(birthDate, now)
    const livedDays = dayIndex(now) - dayIndex(birthDate)
    const nextBirthdayThisYear = new Date(now.getFullYear(), birthDate.getMonth(), birthDate.getDate())
    const nextBirthday =
      dayIndex(nextBirthdayThisYear) >= dayIndex(now)
        ? nextBirthdayThisYear
        : addMonths(nextBirthdayThisYear, 12)
    return {
      years,
      nominal: now.getFullYear() - birthDate.getFullYear() + 1,
      livedDays,
      zodiac: ZODIAC[(birthDate.getFullYear() - 4 + 12000) % 12],
      constellation: constellation(birthDate.getMonth() + 1, birthDate.getDate()),
      nextBirthday,
      daysToBirthday: dayIndex(nextBirthday) - dayIndex(now),
    }
  }, [birth])

  return (
    <ToolLayout title="日期计算器" description="算相差天数与工作日、按天/周/月/年推算日期、换算周岁和下次生日，全部在本地完成">
      <Panel title="计算模式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'diff', label: '日期间隔' },
            { value: 'offset', label: '日期推算' },
            { value: 'age', label: '年龄与生日' },
          ]}
        />
      </Panel>

      {mode === 'diff' && (
        <>
          <Panel title="起止日期">
            <div className={styles.form}>
              <Field label="开始日期">
                <Input type="date" value={start} onChange={setStart} ariaLabel="开始日期" />
              </Field>
              <Field label="结束日期">
                <Input type="date" value={end} onChange={setEnd} ariaLabel="结束日期" />
              </Field>
            </div>
          </Panel>

          {diffResult ? (
            <Panel title="计算结果">
              <div className={styles.grid}>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>相差天数</span>
                  <span className={styles.cardValue}>{diffResult.days}</span>
                  <span className={styles.cardSub}>天</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>含首尾共</span>
                  <span className={styles.cardValue}>{diffResult.inclusive}</span>
                  <span className={styles.cardSub}>天</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>工作日</span>
                  <span className={styles.cardValue}>{diffResult.workdays}</span>
                  <span className={styles.cardSub}>周一至周五</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>完整周</span>
                  <span className={styles.cardValue}>{diffResult.weeks}</span>
                  <span className={styles.cardSub}>余 {diffResult.restDays} 天</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>完整月</span>
                  <span className={styles.cardValue}>{diffResult.months}</span>
                  <span className={styles.cardSub}>整月数</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>完整年</span>
                  <span className={styles.cardValue}>{diffResult.years}</span>
                  <span className={styles.cardSub}>整年数</span>
                </div>
              </div>
              <p className={styles.note}>
                {formatCN(diffResult.from)} → {formatCN(diffResult.to)}
                ；工作日仅排除周六周日，未扣除法定节假日与调休。
              </p>
            </Panel>
          ) : (
            <div className={styles.error}>请填写有效的开始日期和结束日期</div>
          )}
        </>
      )}

      {mode === 'offset' && (
        <>
          <Panel title="推算参数">
            <div className={styles.form}>
              <Field label="基准日期">
                <Input type="date" value={base} onChange={setBase} ariaLabel="基准日期" />
              </Field>
              <Field label="偏移数量" hint="可填负数表示往前推算">
                <Input type="number" value={amount} onChange={setAmount} ariaLabel="偏移数量" />
              </Field>
              <Field label="单位">
                <Select
                  value={unit}
                  onChange={(value) => setUnit(value as OffsetUnit)}
                  ariaLabel="单位"
                  options={[
                    { value: 'day', label: '天' },
                    { value: 'week', label: '周' },
                    { value: 'month', label: '月' },
                    { value: 'year', label: '年' },
                    { value: 'workday', label: '工作日' },
                  ]}
                />
              </Field>
            </div>
          </Panel>

          {offsetResult ? (
            <Panel title="推算结果">
              <div className={styles.result}>
                <span className={styles.resultDate}>{formatCN(offsetResult.result)}</span>
                <span className={styles.resultMeta}>
                  {toISO(offsetResult.baseDate)} 起
                  {offsetResult.delta >= 0 ? '往后' : '往前'} {Math.abs(offsetResult.delta)} 个
                  {unit === 'day' ? '天' : unit === 'week' ? '周' : unit === 'month' ? '月' : unit === 'year' ? '年' : '工作日'}
                  ；相隔 {Math.abs(dayIndex(offsetResult.result) - dayIndex(offsetResult.baseDate))} 天
                </span>
              </div>
            </Panel>
          ) : (
            <div className={styles.error}>请填写有效的基准日期与整数偏移量</div>
          )}
        </>
      )}

      {mode === 'age' && (
        <>
          <Panel title="出生日期">
            <div className={styles.form}>
              <Field label="出生日期">
                <Input type="date" value={birth} onChange={setBirth} ariaLabel="出生日期" />
              </Field>
            </div>
          </Panel>

          {ageResult ? (
            <Panel title="年龄信息">
              <div className={styles.grid}>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>周岁</span>
                  <span className={styles.cardValue}>{ageResult.years}</span>
                  <span className={styles.cardSub}>岁</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>虚岁</span>
                  <span className={styles.cardValue}>{ageResult.nominal}</span>
                  <span className={styles.cardSub}>岁</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>已度过</span>
                  <span className={styles.cardValue}>{ageResult.livedDays}</span>
                  <span className={styles.cardSub}>天</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>生肖</span>
                  <span className={styles.cardValue}>{ageResult.zodiac}</span>
                  <span className={styles.cardSub}>按农历年近似</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>星座</span>
                  <span className={styles.cardValue}>{ageResult.constellation}</span>
                  <span className={styles.cardSub}>按公历日期</span>
                </div>
                <div className={styles.card}>
                  <span className={styles.cardLabel}>距下次生日</span>
                  <span className={styles.cardValue}>{ageResult.daysToBirthday}</span>
                  <span className={styles.cardSub}>{toISO(ageResult.nextBirthday)}</span>
                </div>
              </div>
            </Panel>
          ) : (
            <div className={styles.error}>请填写有效的出生日期</div>
          )}
        </>
      )}
    </ToolLayout>
  )
}
