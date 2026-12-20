import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Input } from '../../shared/components/Controls'

const YEAR = 365 * 86400
const MONTH = 30 * 86400
const WEEK = 7 * 86400

function parseIso(source: string): { seconds: number; parts: Record<string, number> } | string {
  const text = source.trim().toUpperCase().replace(/\s+/g, '')
  if (!text) return '输入为空'
  const match = /^P(?:(\d+(?:\.\d+)?)Y)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(text)
  if (!match || text === 'P' || text === 'PT') return '格式不合法，示例：P1Y2M3DT4H5M6S 或 PT1H30M'
  const [, y, mo, w, d, h, mi, s] = match.map(value => (value === undefined ? 0 : Number(value))) as unknown as number[]
  const parts = { years: y, months: mo, weeks: w, days: d, hours: h, minutes: mi, seconds: s }
  const total = y * YEAR + mo * MONTH + w * WEEK + d * 86400 + h * 3600 + mi * 60 + s
  return { seconds: total, parts }
}

function toIso(totalSeconds: number) {
  let rest = Math.round(totalSeconds)
  const negative = rest < 0
  rest = Math.abs(rest)
  const days = Math.floor(rest / 86400)
  rest -= days * 86400
  const hours = Math.floor(rest / 3600)
  rest -= hours * 3600
  const minutes = Math.floor(rest / 60)
  const seconds = rest - minutes * 60
  const datePart = days > 0 ? `${days}D` : ''
  const timePart = hours || minutes || seconds || !datePart ? `T${hours ? `${hours}H` : ''}${minutes ? `${minutes}M` : ''}${seconds ? `${seconds}S` : ''}` : ''
  return (negative ? '-' : '') + 'P' + datePart + (timePart === 'T' ? 'T0S' : timePart)
}

function human(seconds: number) {
  const units: [string, number][] = [
    ['天', 86400],
    ['小时', 3600],
    ['分', 60],
    ['秒', 1],
  ]
  let rest = Math.abs(Math.round(seconds))
  const parts: string[] = []
  for (const [label, size] of units) {
    const value = Math.floor(rest / size)
    if (value > 0) {
      parts.push(`${value} ${label}`)
      rest -= value * size
    }
  }
  if (!parts.length) return '0 秒'
  return (seconds < 0 ? '−' : '') + parts.join(' ')
}

export default function IsoDurationTool() {
  const [iso, setIso] = useState('P1Y2M3DT4H5M6S')
  const [seconds, setSeconds] = useState('5400')

  const parsed = useMemo(() => parseIso(iso), [iso])
  const generated = useMemo(() => {
    const value = Number(seconds)
    if (!Number.isFinite(value)) return null
    return { iso: toIso(value), human: human(value), days: value / 86400, hours: value / 3600, minutes: value / 60, weeks: value / WEEK, years: value / YEAR }
  }, [seconds])

  const report = useMemo(() => {
    if (typeof parsed === 'string') return parsed
    const p = parsed.parts
    return [
      `原始：${iso.trim().toUpperCase()}`,
      `总秒数：${parsed.seconds}`,
      `总分钟：${(parsed.seconds / 60).toFixed(2)}`,
      `总小时：${(parsed.seconds / 3600).toFixed(4)}`,
      `总天：${(parsed.seconds / 86400).toFixed(4)}`,
      `按 365 天/年、30 天/月折算：${(parsed.seconds / YEAR).toFixed(4)} 年`,
      `可读写法：${human(parsed.seconds)}`,
      `拆解：${p.years}Y ${p.months}M ${p.weeks}W ${p.days}D ${p.hours}H ${p.minutes}M ${p.seconds}S`,
    ].join('\n')
  }, [parsed, iso])

  return (
    <ToolLayout
      title="ISO 8601 时长转换"
      description="P1Y2M3DT4H5M6S 这类时长与秒数双向转换，接口、日历与媒体元数据里常见"
    >
      <Panel title="ISO 时长 → 秒">
        <Field label="ISO 8601 时长" hint="示例：PT1H30M、P2W、P1Y2M3D">
          <Input value={iso} onChange={setIso} placeholder="P1Y2M3DT4H5M6S" />
        </Field>
        {typeof parsed === 'string' ? (
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{parsed}</div>
        ) : (
          <table className="data-table">
            <tbody>
              <tr>
                <th>总秒数</th>
                <td className="mono">{parsed.seconds}</td>
                <th>可读</th>
                <td>{human(parsed.seconds)}</td>
              </tr>
              <tr>
                <th>总天</th>
                <td className="mono">{(parsed.seconds / 86400).toFixed(4)}</td>
                <th>总小时</th>
                <td className="mono">{(parsed.seconds / 3600).toFixed(4)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="秒 → ISO 时长">
        <Field label="秒数" hint="可为小数，转换时四舍五入到秒">
          <Input value={seconds} onChange={setSeconds} type="number" step={60} />
        </Field>
        {generated && (
          <table className="data-table">
            <tbody>
              <tr>
                <th>ISO</th>
                <td className="mono">{generated.iso}</td>
                <th>可读</th>
                <td>{generated.human}</td>
              </tr>
              <tr>
                <th>天</th>
                <td className="mono">{generated.days.toFixed(3)}</td>
                <th>年（365 天）</th>
                <td className="mono">{generated.years.toFixed(4)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="完整结果">
        <ResultBox value={report} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>ISO 8601 的时长以 `P` 开头，日期段与时间段用 `T` 分隔，例如 `P1DT12H` 表示 1 天 12 小时。</li>
          <li>年和月没有固定秒数，本工具按 365 天/年、30 天/月折算，换算出的是近似值；跨月计算请用日历库。</li>
          <li>`P2W` 是周写法，等价于 `P14D`，通常不与天同时出现。</li>
          <li>视频、音频的 `duration` 字段常用 `PT1M30.5S`，Java 的 `java.time.Duration` 只接受日与时间部分。</li>
          <li>严格意义上 ISO 时长允许小数秒，本工具生成时会取整。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
