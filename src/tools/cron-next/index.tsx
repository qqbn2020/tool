import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { nextRuns, parseCron } from '../../shared/runtime/cron'

const EXAMPLES = [
  { label: '每小时整点', expr: '0 * * * *' },
  { label: '每天 9:30', expr: '30 9 * * *' },
  { label: '工作日 8:00', expr: '0 8 * * 1-5' },
  { label: '每 5 分钟', expr: '*/5 * * * *' },
  { label: '每月 1 号凌晨', expr: '0 0 1 * *' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export default function CronNextTool() {
  const [expr, setExpr] = useState('30 9 * * *')
  const [count, setCount] = useState('10')
  const [error, setError] = useState('')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const parsed = parseCron(expr)
      const runs = nextRuns(parsed, Math.min(50, Math.max(1, Number(count) || 10)))
      return { runs, error: '' }
    } catch (err) {
      return { runs: [], error: err instanceof Error ? err.message : '表达式解析失败' }
    }
  }, [expr, count])

  const lines = result.runs.map((d) => {
    const diffMin = Math.round((d.getTime() - Date.now()) / 60000)
    const human = diffMin < 60 ? `${diffMin} 分钟后`
      : diffMin < 1440 ? `${Math.round(diffMin / 60)} 小时后`
      : `${Math.round(diffMin / 1440)} 天后`
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${WEEK[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}   （${human}）`
  }).join('\n')

  return (
    <ToolLayout description="输入 Cron 表达式，立刻列出未来触发时间，用来校验「是不是写成了每 5 秒跑一次」这类低级错误">
      <Panel title="表达式">
        <div className="grid2">
          <Field label="Cron 表达式" hint="分 时 日 月 周；支持 @daily / @hourly 等别名">
            <Input value={expr} onChange={(v) => { setExpr(v); setError('') }} placeholder="30 9 * * *" />
          </Field>
          <Field label="列出条数">
            <Select
              value={count}
              onChange={setCount}
              options={[{ value: '5', label: '5 次' }, { value: '10', label: '10 次' }, { value: '20', label: '20 次' }, { value: '50', label: '50 次' }]}
              ariaLabel="列出条数"
            />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {EXAMPLES.map((e) => (
            <Button key={e.expr} variant="ghost" onClick={() => { setExpr(e.expr); setError('') }}>{e.label}</Button>
          ))}
        </div>
        {(error || result.error) && (
          <p className="faint" style={{ color: 'var(--danger)', marginTop: 10 }}>{error || result.error}</p>
        )}
      </Panel>

      {result.runs.length > 0 && (
        <Panel title="未来触发时间" action={
          <Button
            variant="ghost"
            onClick={() => {
              void navigator.clipboard.writeText(lines)
              toast('已复制', 'success')
            }}
          >复制</Button>
        }>
          <ResultBox value={lines} rows={Math.min(result.runs.length + 1, 14)} />
          <p className="faint" style={{ marginTop: 10, lineHeight: 1.7 }}>
            按当前时区（本机时间）计算，最小粒度 1 分钟；「日」和「周」同时指定时按「或」处理，与 crontab 行为一致。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
