import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function MeetingMinutesTool() {
  const [title, setTitle] = useState('工具站第 39 轮迭代评审')
  const [date, setDate] = useState('2026-12-20')
  const [attendees, setAttendees] = useState('产品-张、前端-李、后端-王')
  const [agenda, setAgenda] = useState('1. 回顾上一轮 15 个工具的上线情况\n2. 讨论新增工具的分类归属\n3. 明确发布节奏与验收标准')
  const [decisions, setDecisions] = useState('新增工具统一放入生活与文本两类\n发布前必须跑通 tsc、lint、build 与落地页核验')
  const [todos, setTodos] = useState('补齐 9 个工具页面, 前端-李, 2026-12-22\n整理分类统计脚本, 后端-王, 2026-12-21')
  const toast = useToast()

  const parsed = useMemo(() => {
    const rows = todos.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
      const parts = line.split(/[,，\t]/).map(s => s.trim())
      return { task: parts[0] ?? '', owner: parts[1] ?? '待定', due: parts[2] ?? '待定' }
    })
    return rows
  }, [todos])

  const markdown = useMemo(() => {
    const lines: string[] = []
    lines.push(`# ${title || '会议纪要'}`)
    lines.push('')
    lines.push(`- 时间：${date || '待定'}`)
    lines.push(`- 参会人：${attendees || '待定'}`)
    lines.push('')
    lines.push('## 议题')
    agenda.split('\n').map(s => s.trim()).filter(Boolean).forEach(a => lines.push(`- ${a.replace(/^\d+[.、]\s*/, '')}`))
    lines.push('')
    lines.push('## 决议')
    decisions.split('\n').map(s => s.trim()).filter(Boolean).forEach(d => lines.push(`- ${d}`))
    lines.push('')
    lines.push('## 待办')
    if (parsed.length === 0) lines.push('| 任务 | 负责人 | 截止 |', '| --- | --- | --- |', '| 无 | - | - |')
    else {
      lines.push('| 任务 | 负责人 | 截止 |', '| --- | --- | --- |')
      parsed.forEach(p => lines.push(`| ${p.task} | ${p.owner} | ${p.due} |`))
    }
    lines.push('')
    lines.push(`> 记录时间：${date || '待定'}，下次同步前请先更新待办状态。`)
    return lines.join('\n')
  }, [title, date, attendees, agenda, decisions, parsed])

  const plain = useMemo(() => markdown.replace(/^#\s+/gm, '【').replace(/\|/g, ' ').replace(/^##\s+/gm, '【'), [markdown])

  return (
    <ToolLayout
      title="会议纪要生成"
      description="填写议题、决议与待办，自动排版成含责任人表格的 Markdown 或纯文本纪要。"
    >
      <Panel title="会议信息">
        <div className="grid2">
          <Field label="会议主题">
            <Input value={title} onChange={setTitle} placeholder="迭代评审" ariaLabel="会议主题" />
          </Field>
          <Field label="日期">
            <Input value={date} onChange={setDate} type="date" ariaLabel="日期" />
          </Field>
        </div>
        <Field label="参会人">
          <Input value={attendees} onChange={setAttendees} placeholder="产品-张、前端-李" ariaLabel="参会人" />
        </Field>
      </Panel>

      <Panel title="内容">
        <Field label="议题（每行一条）">
          <TextBox value={agenda} onChange={setAgenda} rows={4} placeholder="1. 回顾上线情况" />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="决议（每行一条）">
            <TextBox value={decisions} onChange={setDecisions} rows={5} placeholder="新增工具统一归入生活类" />
          </Field>
          <Field label="待办（任务, 负责人, 截止日）">
            <TextBox value={todos} onChange={setTodos} rows={5} placeholder="补齐页面, 前端-李, 2026-12-22" />
          </Field>
        </div>
      </Panel>

      <Panel title="待办核对">
        {parsed.length === 0 ? (
          <div className="faint">尚未填写待办</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr><th>#</th><th>任务</th><th>负责人</th><th>截止</th><th>状态</th></tr>
            </thead>
            <tbody>
              {parsed.map((p, i) => (
                <tr key={i}>
                  <td className="mono">{i + 1}</td>
                  <td>{p.task || <span style={{ color: 'var(--danger)' }}>任务名为空</span>}</td>
                  <td>{p.owner}</td>
                  <td className="mono">{p.due}</td>
                  <td><span className={p.owner === '待定' || p.due === '待定' ? 'chip' : 'chip chip-ok'}>{p.owner === '待定' || p.due === '待定' ? '待补齐' : '完整'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel
        title="Markdown 纪要"
        action={
          <Button
            onClick={() => {
              void copyText(markdown)
              toast('已复制 Markdown', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={markdown} rows={14} />
      </Panel>

      <Panel
        title="纯文本纪要"
        action={
          <Button
            onClick={() => {
              void copyText(plain)
              toast('已复制纯文本', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={plain} rows={12} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>待办必须同时有负责人和截止日，缺一项就会在「待办核对」里标成待补齐。</li>
          <li>决议只写「定了什么」，讨论过程另记，避免纪要被过程淹没。</li>
          <li>好的纪要在 24 小时内发出，超过一天共识会开始衰减。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
