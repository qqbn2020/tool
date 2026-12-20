import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Style = 'plain' | 'markdown' | 'email'

export default function WeeklyReportTool() {
  const [name, setName] = useState('张三')
  const [period, setPeriod] = useState('2026-12-14 ~ 2026-12-20')
  const [done, setDone] = useState('完成订单模块接口联调\n修复支付回调重复入账问题\n输出对账单导出脚本')
  const [doing, setDoing] = useState('对账页面前端改造（60%）')
  const [next, setNext] = useState('上线对账功能并灰度\n补充支付异常监控告警')
  const [risks, setRisks] = useState('第三方支付回调偶发超时，需要加补偿任务')
  const [style, setStyle] = useState<Style>('markdown')
  const toast = useToast()

  const lines = (text: string) => text.split('\n').map(l => l.trim().replace(/^[-*•\d.、\s]+/, '')).filter(Boolean)

  const report = useMemo(() => {
    const doneList = lines(done)
    const doingList = lines(doing)
    const nextList = lines(next)
    const riskList = lines(risks)
    const out: string[] = []
    if (style === 'plain') {
      out.push(`【${period} 周报】${name}`)
      out.push('')
      out.push('一、本周完成')
      doneList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      if (doingList.length) {
        out.push('')
        out.push('二、进行中')
        doingList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      }
      out.push('')
      out.push(`${doingList.length ? '三' : '二'}、下周计划`)
      nextList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      if (riskList.length) {
        out.push('')
        out.push(`${doingList.length ? '四' : '三'}、风险与需要支持`)
        riskList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      }
    } else if (style === 'markdown') {
      out.push(`# ${period} 周报`)
      out.push('')
      out.push(`**汇报人**：${name}`)
      out.push('')
      out.push('## 本周完成')
      doneList.forEach(item => out.push(`- ${item}`))
      if (doingList.length) {
        out.push('')
        out.push('## 进行中')
        doingList.forEach(item => out.push(`- ${item}`))
      }
      out.push('')
      out.push('## 下周计划')
      nextList.forEach(item => out.push(`- ${item}`))
      if (riskList.length) {
        out.push('')
        out.push('## 风险与需要支持')
        riskList.forEach(item => out.push(`- ${item}`))
      }
    } else {
      out.push(`主题：${period} 周报（${name}）`)
      out.push('')
      out.push(`领导好，本周工作汇报如下：`)
      out.push('')
      out.push('一、本周完成')
      doneList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      if (doingList.length) {
        out.push('')
        out.push('二、进行中')
        doingList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      }
      out.push('')
      out.push('三、下周计划')
      nextList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      if (riskList.length) {
        out.push('')
        out.push('四、风险与需要支持')
        riskList.forEach((item, i) => out.push(`${i + 1}. ${item}`))
      }
      out.push('')
      out.push('以上，如需调整请随时告知。')
    }
    return out.join('\n')
  }, [name, period, done, doing, next, risks, style])

  const stats = useMemo(() => ({
    done: lines(done).length,
    doing: lines(doing).length,
    next: lines(next).length,
    risks: lines(risks).length,
  }), [done, doing, next, risks])

  return (
    <ToolLayout
      title="周报生成器"
      description="把条目化的工作内容整理成结构清晰的周报，支持纯文本、Markdown 与邮件三种格式。"
    >
      <Panel title="基本信息">
        <div className="grid2">
          <Field label="汇报人">
            <Input value={name} onChange={setName} ariaLabel="汇报人" />
          </Field>
          <Field label="周期">
            <Input value={period} onChange={setPeriod} ariaLabel="周期" />
          </Field>
          <Field label="输出格式">
            <Segmented
              value={style}
              onChange={value => setStyle(value as Style)}
              options={[
                { value: 'plain', label: '纯文本' },
                { value: 'markdown', label: 'Markdown' },
                { value: 'email', label: '邮件' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="内容（每行一条）">
        <div className="grid2">
          <Field label="本周完成">
            <TextBox value={done} onChange={setDone} rows={5} placeholder="每行一条" />
          </Field>
          <Field label="进行中">
            <TextBox value={doing} onChange={setDoing} rows={5} placeholder="可留空" />
          </Field>
          <Field label="下周计划">
            <TextBox value={next} onChange={setNext} rows={4} placeholder="每行一条" />
          </Field>
          <Field label="风险与需要支持">
            <TextBox value={risks} onChange={setRisks} rows={4} placeholder="可留空" />
          </Field>
        </div>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">完成 {stats.done}</span>
          <span className="chip mono">进行中 {stats.doing}</span>
          <span className="chip mono">下周 {stats.next}</span>
          <span className="chip mono">风险 {stats.risks}</span>
        </div>
      </Panel>

      <Panel
        title="周报正文"
        action={
          <Button
            onClick={() => {
              void copyText(report)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={report} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>每行一条，行首的 `-`、`*`、数字序号会被自动去掉，避免重复编号。</li>
          <li>写周报的关键是结果可验证：写清「做了什么 + 带来什么变化 + 数据」，比罗列过程更有说服力。</li>
          <li>风险项要带「需要谁做什么」，否则容易被当作情绪宣泄。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
