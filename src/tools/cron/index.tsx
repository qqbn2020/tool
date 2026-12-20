import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './cron.module.css'

interface Spec {
  key: string
  label: string
  unit: string
  min: number
  max: number
  names?: Record<string, number>
}

const MONTH_ALIASES: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
}

const DOW_ALIASES: Record<string, number> = {
  SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6,
}

const SPECS: Spec[] = [
  { key: 'minute', label: '分钟', unit: '分钟', min: 0, max: 59 },
  { key: 'hour', label: '小时', unit: '小时', min: 0, max: 23 },
  { key: 'day', label: '日', unit: '天', min: 1, max: 31 },
  { key: 'month', label: '月', unit: '个月', min: 1, max: 12, names: MONTH_ALIASES },
  { key: 'week', label: '星期', unit: '天', min: 0, max: 7, names: DOW_ALIASES },
]

const SECOND_SPEC: Spec = { key: 'second', label: '秒', unit: '秒', min: 0, max: 59 }

interface ParsedField {
  values: number[]
  wildcard: boolean
  raw: string
}

interface ParsedCron {
  fields: { spec: Spec; field: ParsedField }[]
  hasSeconds: boolean
  minutes: number[]
  hours: number[]
  seconds: number[]
  dayOfMonth: ParsedField
  month: ParsedField
  dayOfWeek: ParsedField
  summary: string
}

function toNumber(token: string, spec: Spec): number {
  const upper = token.trim().toUpperCase()
  if (spec.names && spec.names[upper] !== undefined) return spec.names[upper]
  const value = Number(token)
  if (!Number.isInteger(value)) throw new Error(`「${spec.label}」字段的「${token}」不是有效数字`)
  if (value < spec.min || value > spec.max) {
    throw new Error(`「${spec.label}」字段的「${token}」超出范围 ${spec.min}-${spec.max}`)
  }
  return value
}

function parseField(raw: string, spec: Spec): ParsedField {
  const values = new Set<number>()
  let wildcard = false

  for (const token of raw.split(',')) {
    const piece = token.trim()
    if (!piece) throw new Error(`「${spec.label}」字段存在空片段`)
    const [rangePart, stepPart] = piece.split('/')
    const step = stepPart === undefined ? 1 : Number(stepPart)
    if (!Number.isInteger(step) || step < 1) throw new Error(`「${spec.label}」字段的步长「${stepPart}」无效`)

    let from: number
    let to: number

    if (rangePart === '*' || rangePart === '?') {
      from = spec.min
      to = spec.max
      if (step === 1) wildcard = true
    } else if (rangePart.includes('-')) {
      const [startText, endText] = rangePart.split('-')
      from = toNumber(startText, spec)
      to = toNumber(endText, spec)
      if (from > to) throw new Error(`「${spec.label}」字段的范围「${rangePart}」起止颠倒`)
    } else {
      from = toNumber(rangePart, spec)
      to = stepPart === undefined ? from : spec.max
    }

    for (let value = from; value <= to; value += step) values.add(value)
  }

  const list = Array.from(values).sort((a, b) => a - b)
  const normalized =
    spec.key === 'week'
      ? Array.from(new Set(list.map((value) => (value === 7 ? 0 : value)))).sort((a, b) => a - b)
      : list
  return { values: normalized, wildcard, raw: raw.trim() }
}

function formatWeek(token: string): string {
  const upper = token.trim().toUpperCase()
  if (DOW_ALIASES[upper] !== undefined) return `周${'日一二三四五六'[DOW_ALIASES[upper]]}`
  const value = Number(token)
  if (value === 7) return '周日'
  if (Number.isInteger(value) && value >= 0 && value <= 6) return `周${'日一二三四五六'[value]}`
  return token
}

function describeToken(token: string, spec: Spec): string {
  const [rangePart, stepPart] = token.trim().split('/')

  if (rangePart === '*' || rangePart === '?') {
    return stepPart ? `每 ${stepPart} ${spec.unit}` : `每${spec.unit}`
  }
  if (rangePart.includes('-')) {
    const [start, end] = rangePart.split('-').map((text) => (spec.key === 'week' ? formatWeek(text) : text))
    return stepPart ? `${start} 到 ${end}，步长 ${stepPart}` : `${start} 到 ${end}`
  }
  if (stepPart) return `从 ${rangePart} 起每 ${stepPart} ${spec.unit}`
  return spec.key === 'week' ? formatWeek(rangePart) : `${rangePart} ${spec.unit}`
}

function describeField(field: ParsedField, spec: Spec): string {
  return field.raw
    .split(',')
    .map((token) => describeToken(token, spec))
    .join('、')
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function dayMatches(date: Date, dayOfMonth: ParsedField, dayOfWeek: ParsedField): boolean {
  const domOk = dayOfMonth.values.includes(date.getDate())
  const dowOk = dayOfWeek.values.includes(date.getDay())
  const domRestricted = !dayOfMonth.wildcard
  const dowRestricted = !dayOfWeek.wildcard
  if (domRestricted && dowRestricted) return domOk || dowOk
  if (domRestricted) return domOk
  if (dowRestricted) return dowOk
  return true
}

function nextRuns(parsed: ParsedCron, from: Date, count: number): Date[] {
  const result: Date[] = []
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const limit = from.getTime()

  for (let offset = 0; offset < 1500 && result.length < count; offset++) {
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset)
    if (!parsed.month.values.includes(day.getMonth() + 1)) continue
    if (!dayMatches(day, parsed.dayOfMonth, parsed.dayOfWeek)) continue

    let done = false
    for (const hour of parsed.hours) {
      for (const minute of parsed.minutes) {
        for (const second of parsed.seconds) {
          const time = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, second)
          if (time.getTime() <= limit) continue
          result.push(time)
          if (result.length >= count) {
            done = true
            break
          }
        }
        if (done) break
      }
      if (done) break
    }
  }

  return result
}

function summarize(parsed: ParsedCron): string {
  const [minuteItem, hourItem, dayItem, monthItem, weekItem] = parsed.fields
  const minute = minuteItem.field
  const hour = hourItem.field
  const day = dayItem.field
  const month = monthItem.field
  const week = weekItem.field

  const timePart = (() => {
    if (minute.raw === '*' && hour.raw === '*') return parsed.hasSeconds ? '每秒' : '每分钟'
    if (minute.raw.startsWith('*/') && hour.raw === '*') return `每 ${minute.raw.slice(2)} 分钟`
    if (minute.wildcard) return `每小时的第 ${minute.values.slice(0, 6).join('、')} 分`
    if (hour.raw === '*') {
      return minute.values.length === 1
        ? `每小时第 ${minute.values[0]} 分钟`
        : `每小时的第 ${minute.values.join('、')} 分钟`
    }
    if (hour.values.length === 1 && minute.values.length === 1) return `${pad(hour.values[0])}:${pad(minute.values[0])}`
    if (hour.values.length === 1) return `${pad(hour.values[0])} 点的第 ${minute.values.join('、')} 分钟`
    return `${hour.values.map((item) => pad(item)).join('、')} 点`
  })()

  const dayPart = (() => {
    if (week.raw === '*' && day.raw === '*') return '每天'
    if (week.raw !== '*') {
      const names = week.values.map((value) => `周${'日一二三四五六'[value]}`).join('、')
      return `每${names}`
    }
    if (day.raw !== '*') return `每月 ${day.values.join('、')} 日`
    return '每天'
  })()

  const monthPart = month.raw === '*' ? '' : `（限 ${month.values.join('、')} 月）`
  const secondPart = parsed.hasSeconds && parsed.seconds[0] !== 0 ? `第 ${parsed.seconds.join('、')} 秒` : ''

  return `${dayPart} ${timePart}${secondPart ? ` ${secondPart}` : ''} 执行${monthPart}`
}

function parseCron(expression: string): ParsedCron {
  const parts = expression.trim().split(/\s+/).filter(Boolean)
  if (parts.length !== 5 && parts.length !== 6) {
    throw new Error('需要 5 个字段（分 时 日 月 周）或 6 个字段（秒 分 时 日 月 周）')
  }
  const hasSeconds = parts.length === 6
  const specs = hasSeconds ? [SECOND_SPEC, ...SPECS] : SPECS
  const fields = parts.map((part, index) => ({ spec: specs[index], field: parseField(part, specs[index]) }))
  const offset = hasSeconds ? 1 : 0

  const parsed: ParsedCron = {
    fields,
    hasSeconds,
    minutes: fields[offset].field.values,
    hours: fields[offset + 1].field.values,
    seconds: hasSeconds ? fields[0].field.values : [0],
    dayOfMonth: fields[offset + 2].field,
    month: fields[offset + 3].field,
    dayOfWeek: fields[offset + 4].field,
    summary: '',
  }
  parsed.summary = summarize(parsed)
  return parsed
}

const PRESETS = [
  { label: '每分钟', value: '* * * * *' },
  { label: '每 5 分钟', value: '*/5 * * * *' },
  { label: '每小时整点', value: '0 * * * *' },
  { label: '每天 0 点', value: '0 0 * * *' },
  { label: '每天 9 点', value: '0 9 * * *' },
  { label: '9:30 与 18:00', value: '30 9,18 * * *' },
  { label: '工作日 9 点', value: '0 9 * * 1-5' },
  { label: '每周一 8 点', value: '0 8 * * 1' },
  { label: '每月 1 号', value: '0 0 1 * *' },
  { label: '每 30 秒', value: '*/30 * * * * *' },
]

const dayFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

function formatDistance(target: Date, from: Date): string {
  const diff = Math.max(0, target.getTime() - from.getTime())
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return `${Math.max(1, Math.round(diff / 1000))} 秒后`
  if (minutes < 60) return `${minutes} 分钟后`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时 ${minutes % 60} 分钟后`
  return `${Math.floor(hours / 24)} 天 ${hours % 24} 小时后`
}

export default function CronTool() {
  const [expression, setExpression] = useState('0 9 * * 1-5')
  const [count, setCount] = useState('10')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const parsed = parseCron(expression)
      const reference = new Date()
      const limit = Math.min(Math.max(Number(count) || 10, 1), 50)
      return { parsed, error: '', runs: nextRuns(parsed, reference, limit), reference }
    } catch (err) {
      return { parsed: null, error: err instanceof Error ? err.message : '表达式解析失败', runs: [], reference: new Date() }
    }
  }, [expression, count])

  return (
    <ToolLayout
      title="Cron 表达式解析"
      description="粘贴 Cron 表达式，查看每个字段的中文含义、人类可读描述和接下来的执行时间"
    >
      <Panel
        title="Cron 表达式"
        action={
          <div className="row">
            <Button
              variant="ghost"
              onClick={async () => {
                if (await copyText(expression.trim())) toast('已复制表达式', 'success')
                else toast('复制失败', 'error')
              }}
            >
              复制
            </Button>
          </div>
        }
      >
        <div className={styles.exprRow}>
          <Input value={expression} onChange={setExpression} placeholder="0 9 * * 1-5" ariaLabel="Cron 表达式" />
          <Field label="预览条数">
            <Select
              value={count}
              onChange={setCount}
              ariaLabel="预览条数"
              options={[
                { value: '5', label: '5 次' },
                { value: '10', label: '10 次' },
                { value: '20', label: '20 次' },
                { value: '50', label: '50 次' },
              ]}
            />
          </Field>
        </div>

        <div className={styles.presets}>
          {PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              className={`chip ${preset.value === expression.trim() ? 'chip-ok' : ''}`}
              onClick={() => setExpression(preset.value)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </Panel>

      {result.error && <div className={styles.error}>✗ {result.error}</div>}

      {result.parsed && (
        <>
          <div className={styles.summary}>
            <span className={styles.summaryLabel}>执行规则</span>
            <span className={styles.summaryText}>{result.parsed.summary}</span>
            <span className={styles.summaryMeta}>
              {result.parsed.hasSeconds ? '6 字段（含秒）' : '5 字段（不含秒）'}
            </span>
          </div>

          <Panel title="字段解析">
            <div className={styles.tableWrap}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>字段</th>
                    <th>表达式</th>
                    <th>含义</th>
                    <th>展开值</th>
                  </tr>
                </thead>
                <tbody>
                  {result.parsed.fields.map(({ spec, field }) => (
                    <tr key={spec.key}>
                      <td>{spec.label}</td>
                      <td className="mono">{field.raw}</td>
                      <td>{describeField(field, spec)}</td>
                      <td className="mono faint">
                        {field.values.length > 12
                          ? `${field.values.slice(0, 12).join(',')} … 共 ${field.values.length} 个`
                          : spec.key === 'week'
                            ? field.values.map((value) => formatWeek(String(value))).join(' ')
                            : field.values.join(',')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="接下来的执行时间">
            {result.runs.length === 0 ? (
              <div className={styles.empty}>该表达式在未来 1500 天内没有可执行时间，请检查日期与月份的组合。</div>
            ) : (
              <div className={styles.tableWrap}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 60 }}>#</th>
                      <th>执行时间</th>
                      <th>距离现在</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.runs.map((run, index) => (
                      <tr key={run.getTime()}>
                        <td className="faint">{index + 1}</td>
                        <td className="mono">{dayFormat.format(run)}</td>
                        <td className="faint">{formatDistance(run, result.reference)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
