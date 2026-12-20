import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const DAY = 86400000

const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function StudyPlanTool() {
  const [exam, setExam] = useState('2027-06-07')
  const [subjects, setSubjects] = useState('数学, 英语, 专业课')
  const [hours, setHours] = useState('4')
  const [rounds, setRounds] = useState('3')
  const [startDate, setStartDate] = useState(fmtDate(new Date()))
  const toast = useToast()

  const result = useMemo(() => {
    const start = new Date(startDate + 'T00:00:00')
    const end = new Date(exam + 'T00:00:00')
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { ok: false as const, error: '日期格式应为 YYYY-MM-DD' }
    const days = Math.round((end.getTime() - start.getTime()) / DAY)
    if (days <= 0) return { ok: false as const, error: '考试日期需要晚于开始日期' }
    const list = subjects.split(/[,，、\n]/).map(s => s.trim()).filter(Boolean)
    if (list.length === 0) return { ok: false as const, error: '请至少填写一个科目' }
    const dailyHours = Number(hours)
    if (!Number.isFinite(dailyHours) || dailyHours <= 0) return { ok: false as const, error: '每日学习时长需大于 0' }
    const roundCount = Math.max(1, Math.round(Number(rounds) || 1))
    const perSubjectDays = Math.floor(days / list.length)
    const plan = list.map((subject, index) => {
      const begin = new Date(start.getTime() + index * perSubjectDays * DAY)
      const finish = new Date(begin.getTime() + (perSubjectDays - 1) * DAY)
      return {
        subject,
        days: perSubjectDays,
        hours: perSubjectDays * dailyHours,
        begin: fmtDate(begin),
        finish: fmtDate(finish),
      }
    })
    const totalHours = days * dailyHours
    return { ok: true as const, days, plan, totalHours, dailyHours, roundCount, perRound: totalHours / roundCount }
  }, [exam, subjects, hours, rounds, startDate])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`考试日期：${exam}，从 ${startDate} 起还有 ${result.days} 天`)
    lines.push(`每日投入 ${result.dailyHours} 小时，总可用 ${result.totalHours.toFixed(0)} 小时`)
    lines.push(`按 ${result.roundCount} 轮复习，每轮约 ${result.perRound.toFixed(0)} 小时`)
    lines.push('')
    lines.push('科目排期：')
    for (const p of result.plan) {
      lines.push(`  ${p.subject}：${p.begin} → ${p.finish}，${p.days} 天 / ${p.hours.toFixed(0)} 小时`)
    }
    lines.push('')
    lines.push('每日节奏建议：')
    lines.push(`  上午 ${(result.dailyHours / 2).toFixed(1)} h 学新内容，下午 ${(result.dailyHours / 4).toFixed(1)} h 做题，晚上 ${(result.dailyHours / 4).toFixed(1)} h 复盘错题`)
    lines.push('  每 7 天留 1 天做整章回测，最后 10% 时间只做真题与错题')
    return lines.join('\n')
  }, [result, exam, startDate])

  return (
    <ToolLayout
      title="学习计划生成器"
      description="按考试日期、科目与每日可用时长，把剩余时间均分到各科并给出复习轮次与每日节奏建议。"
    >
      <Panel title="目标与时间">
        <div className="grid2">
          <Field label="开始日期">
            <Input value={startDate} onChange={setStartDate} type="date" ariaLabel="开始日期" />
          </Field>
          <Field label="考试日期">
            <Input value={exam} onChange={setExam} type="date" ariaLabel="考试日期" />
          </Field>
          <Field label="每日学习时长（小时）">
            <Input value={hours} onChange={setHours} type="number" step={0.5} ariaLabel="每日时长" />
          </Field>
          <Field label="复习轮次">
            <Input value={rounds} onChange={setRounds} type="number" min={1} step={1} ariaLabel="复习轮次" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      <Panel title="科目">
        <Field label="科目列表" hint="用逗号或换行分隔">
          <TextBox value={subjects} onChange={setSubjects} rows={3} placeholder="数学, 英语, 专业课" />
        </Field>
      </Panel>

      {result.ok && (
        <Panel title="排期">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.days} 天</span>
            <span className="chip mono">{result.totalHours.toFixed(0)} 小时</span>
            <span className="chip mono">{result.plan.length} 个科目</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>科目</th><th>起止</th><th>天数</th><th>小时</th></tr>
            </thead>
            <tbody>
              {result.plan.map(p => (
                <tr key={p.subject}>
                  <td>{p.subject}</td>
                  <td className="mono">{p.begin} → {p.finish}</td>
                  <td className="mono">{p.days}</td>
                  <td className="mono">{p.hours.toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="计划文本"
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>默认按科目顺序平均分配天数，强项科目可自行压缩、弱项多留时间。</li>
          <li>复习轮次用于把总时长切成「基础—强化—冲刺」，每轮时长相同只是粗算，冲刺阶段通常更短。</li>
          <li>计划只是框架，真正有效的是每日可执行的清单与错题复盘。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
