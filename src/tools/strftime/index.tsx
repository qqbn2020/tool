import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const CN_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const pad = (value: number, width = 2): string => String(value).padStart(width, '0')

const localInput = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

interface Parts {
  y: number
  m: number
  d: number
  H: number
  i: number
  s: number
  weekday: number
  monthName: string
  monthShort: string
  weekdayName: string
  weekdayShort: string
  offset: string
  unix: number
  iso: string
}

const format = (date: Date): Parts => {
  const offsetMinutes = -date.getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMinutes)
  return {
    y: date.getFullYear(),
    m: date.getMonth() + 1,
    d: date.getDate(),
    H: date.getHours(),
    i: date.getMinutes(),
    s: date.getSeconds(),
    weekday: date.getDay(),
    monthName: MONTH_NAMES[date.getMonth()],
    monthShort: MONTH_NAMES[date.getMonth()].slice(0, 3),
    weekdayName: WEEKDAY_NAMES[date.getDay()],
    weekdayShort: WEEKDAY_NAMES[date.getDay()].slice(0, 3),
    offset: `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`,
    unix: Math.floor(date.getTime() / 1000),
    iso: date.toISOString(),
  }
}

const TOKENS: [string, string, string, string, string][] = [
  ['Y', '%Y', 'YYYY', 'yyyy', '四位年份 2026'],
  ['m', '%m', 'MM', 'MM', '两位月份 01–12'],
  ['d', '%d', 'DD', 'dd', '两位日期 01–31'],
  ['H', '%H', 'HH', 'HH', '24 小时制 00–23'],
  ['i', '%M', 'mm', 'mm', '分钟 00–59'],
  ['s', '%S', 'ss', 'ss', '秒 00–59'],
  ['j', '%-d', 'D', 'd', '不补零的日期'],
  ['n', '%-m', 'M', 'M', '不补零的月份'],
  ['N', '%u', 'E', 'u', 'ISO 周几 1–7'],
  ['w', '%w', 'd', 'u', '周几 0–6（周日为 0）'],
  ['D', '%a', 'ddd', 'EEE', '英文星期缩写 Mon'],
  ['l', '%A', 'dddd', 'EEEE', '英文星期全称 Monday'],
  ['M', '%b', 'MMM', 'MMM', '英文月份缩写 Jan'],
  ['F', '%B', 'MMMM', 'MMMM', '英文月份全称 January'],
  ['U', '%s', 'X', 'X', 'Unix 时间戳（秒）'],
  ['c', '%FT%T%z', 'YYYY-MM-DDTHH:mm:ssZ', 'yyyy-MM-dd HH:mm:ssXXX', 'ISO 8601'],
]

export default function StrftimeTool() {
  const [raw, setRaw] = useState(localInput())
  const toast = useToast()

  const out = useMemo(() => {
    const date = new Date(raw)
    if (Number.isNaN(date.getTime())) return { error: '请选择一个有效时间', rows: [] as [string, string][] }
    const t = format(date)
    const rows: [string, string][] = [
      ['PHP date()', `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.H)}:${pad(t.i)}:${pad(t.s)}`],
      ['C strftime', `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.H)}:${pad(t.i)}:${pad(t.s)}`],
      ['moment / dayjs', `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.H)}:${pad(t.i)}:${pad(t.s)}`],
      ['Go layout', `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.H)}:${pad(t.i)}:${pad(t.s)}`],
      ['Java DateTimeFormatter', `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.H)}:${pad(t.i)}:${pad(t.s)}`],
      ['ISO 8601（本地）', `${t.y}-${pad(t.m)}-${pad(t.d)}T${pad(t.H)}:${pad(t.i)}:${pad(t.s)}${t.offset}`],
      ['ISO 8601（UTC）', t.iso],
      ['RFC 2822', `${t.weekdayShort}, ${pad(t.d)} ${t.monthShort} ${t.y} ${pad(t.H)}:${pad(t.i)}:${pad(t.s)} ${t.offset}`],
      ['中文', `${t.y} 年 ${t.m} 月 ${t.d} 日 ${CN_WEEKDAYS[t.weekday]} ${pad(t.H)}:${pad(t.i)}`],
      ['Unix 时间戳', `${t.unix}（毫秒 ${t.unix * 1000}）`],
    ]
    const tokenRows: [string, string][] = [
      ['四位年 / 两位月', `PHP Y-m  →  ${t.y}-${pad(t.m)}`],
      ['两位日 / 24 小时', `PHP d-H  →  ${pad(t.d)}-${pad(t.H)}`],
      ['英文月份全称', `PHP F  →  ${t.monthName}`],
      ['英文星期全称', `PHP l  →  ${t.weekdayName}`],
      ['ISO 周几（1–7）', `PHP N  →  ${t.weekday === 0 ? 7 : t.weekday}`],
      ['时区偏移', `PHP P  →  ${t.offset}`],
    ]
    return { error: '', rows, tokenRows }
  }, [raw])

  return (
    <ToolLayout title="时间格式速查" description="选一个时刻，同时看到 PHP / strftime / moment / Go / Java 的标准写法，改格式不用再翻文档">
      <Panel
        title="选择时间"
        action={
          <Button variant="ghost" onClick={() => copyText(out.rows.map(([label, value]) => `${label}\t${value}`).join('\n')).then((ok) => toast(ok ? '已复制全部' : '复制失败', ok ? 'success' : 'error'))}>
            复制全部
          </Button>
        }
      >
        <Field label="本地日期时间" hint="按浏览器本地时区解读">
          <Input value={raw} onChange={setRaw} type="text" placeholder="2026-12-20T08:30" ariaLabel="日期时间" />
        </Field>
        {out.error && <p className="faint" style={{ marginTop: 10 }}>{out.error}</p>}
      </Panel>

      {!out.error && (
        <>
          <Panel title="同一时刻的常见写法">
            <table className="data-table">
              <tbody>
                {out.rows.map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ width: 210 }}>{label}</td>
                    <td className="mono" style={{ wordBreak: 'break-all' }}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="当前时刻的占位符取值">
            <table className="data-table">
              <tbody>
                {out.tokenRows?.map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ width: 210 }}>{label}</td>
                    <td className="mono">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="占位符对照表">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>PHP</th>
                  <th style={{ width: 90 }}>strftime</th>
                  <th style={{ width: 120 }}>moment</th>
                  <th style={{ width: 130 }}>Java</th>
                  <th>含义</th>
                </tr>
              </thead>
              <tbody>
                {TOKENS.map(([php, strf, moment, java, desc]) => (
                  <tr key={php}>
                    <td className="mono">{php}</td>
                    <td className="mono">{strf}</td>
                    <td className="mono">{moment}</td>
                    <td className="mono">{java}</td>
                    <td className="faint">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              注意坑：PHP 的 i 是分钟、m 是月份、n 是不补零月份；Go 的 layout 不是占位符而是「2006-01-02 15:04:05」这串参考时间本身；Java 的 MM 是月、mm 才是分。
            </p>
          </Panel>

          <Panel title="格式化结果（速查）">
            <ResultBox value={out.rows.map(([label, value]) => `${label}: ${value}`).join('\n')} rows={8} />
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
