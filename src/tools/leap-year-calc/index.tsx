import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

export default function LeapYearCalcTool() {
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [range, setRange] = useState('12')
  const toast = useToast()

  const result = useMemo(() => {
    const y = Math.round(Number(year))
    const n = Math.max(1, Math.min(60, Math.round(Number(range))))
    if (!Number.isFinite(y) || y < 1 || y > 9999) return { ok: false as const, error: '年份需在 1–9999 之间' }
    const leap = isLeap(y)
    const days = leap ? 366 : 365
    const list = Array.from({ length: n }, (_, i) => {
      const yy = y + i
      return { year: yy, leap: isLeap(yy), feb: isLeap(yy) ? 29 : 28, days: isLeap(yy) ? 366 : 365 }
    })
    const reason = y % 400 === 0
      ? '能被 400 整除'
      : y % 100 === 0
        ? '能被 100 但不能被 400 整除'
        : y % 4 === 0
          ? '能被 4 整除且不能被 100 整除'
          : '不能被 4 整除'
    const nextLeap = (() => {
      let k = y
      while (k < 9999 && !isLeap(k)) k++
      return k
    })()
    const prevLeap = (() => {
      let k = y
      while (k > 1 && !isLeap(k)) k--
      return k
    })()
    return { ok: true as const, leap, days, feb: leap ? 29 : 28, list, reason, nextLeap, prevLeap, y }
  }, [year, range])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`${result.y} 年${result.leap ? '是' : '不是'}闰年（${result.reason}）`)
    lines.push(`二月 ${result.feb} 天，全年 ${result.days} 天`)
    lines.push(`上一个闰年 ${result.prevLeap}，下一个闰年 ${result.nextLeap}`)
    lines.push('')
    lines.push('年份\t闰年\t二月\t全年天数')
    for (const r of result.list) lines.push(`${r.year}\t${r.leap ? '是' : '否'}\t${r.feb}\t${r.days}`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="闰年与二月天数"
      description="按「四年一闰、百年不闰、四百年再闰」判断闰年，查二月天数并列出连续年份对照。"
    >
      <Panel title="输入">
        <div className="grid2">
          <Field label="年份">
            <Input value={year} onChange={setYear} type="number" min={1} max={9999} step={1} ariaLabel="年份" />
          </Field>
          <Field label="连续查看年数">
            <Input value={range} onChange={setRange} type="number" min={1} max={60} step={1} ariaLabel="连续年数" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="判断结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className={result.leap ? 'chip chip-ok' : 'chip'}>{result.leap ? '闰年 366 天' : '平年 365 天'}</span>
            <span className="chip mono">二月 {result.feb} 天</span>
            <span className="chip mono">下次闰年 {result.nextLeap}</span>
          </div>
          <div className="faint" style={{ fontSize: 13, marginBottom: 10 }}>判定依据：{result.reason}</div>
          <table className="data-table">
            <thead><tr><th>年份</th><th>闰年</th><th>二月</th><th>全年</th></tr></thead>
            <tbody>
              {result.list.map(r => (
                <tr key={r.year}>
                  <td className="mono">{r.year}</td>
                  <td>{r.leap ? '是' : '否'}</td>
                  <td className="mono">{r.feb}</td>
                  <td className="mono">{r.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>公历规则：能被 4 整除且不能被 100 整除，或能被 400 整除即为闰年，所以 1900 不是、2000 是。</li>
          <li>闰年多出的 2 月 29 日是为了补偿回归年 365.2422 天与 365 天的差值。</li>
          <li>按月加减日期、算工龄、算利息时，2 月 29 日出生者的「生日」处理需按业务约定单独明确。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
