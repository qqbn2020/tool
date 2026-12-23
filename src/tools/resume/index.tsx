import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, TextBox } from '../../shared/components/Controls'

interface Line {
  left: string
  sub: string
  body: string
}

const parse = (text: string): Line[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((item) => item.trim())
      return { left: parts[0] || '', sub: parts[1] || '', body: parts[2] || '' }
    })

export default function ResumeTool() {
  const [name, setName] = useState('张三')
  const [job, setJob] = useState('资深 PHP 全栈工程师')
  const [phone, setPhone] = useState('138-0000-0000')
  const [email, setEmail] = useState('zhangsan@example.com')
  const [city, setCity] = useState('武汉')
  const [summary, setSummary] = useState('10 年 Web 全栈开发经验，主导过电商、医药、保险 SaaS 等多个中大型系统；熟悉 Laravel 生态与高并发场景治理，能独立完成从需求到部署的全流程。')
  const [skills, setSkills] = useState('PHP, Laravel, MySQL, Redis, Swoole, Vue, UniApp, Nginx, Docker')
  const [work, setWork] = useState('2021.03 - 至今 | 某科技公司 | 技术负责人\n负责保险 SaaS 平台架构与团队管理，主导订单、理赔核心链路重构，接口平均响应从 380ms 降到 90ms。\n2017.06 - 2021.02 | 某电商公司 | 高级开发工程师\n负责秒杀系统与分销体系，通过 Redis 预扣减与队列削峰支撑单日 120 万订单。')
  const [edu, setEdu] = useState('2010.09 - 2014.06 | 某大学 | 计算机科学与技术 · 本科')

  const workLines = useMemo(() => parse(work), [work])
  const eduLines = useMemo(() => parse(edu), [edu])
  const skillList = skills.split(/[,，]/).map((item) => item.trim()).filter(Boolean)

  const print = () => window.print()

  return (
    <ToolLayout description="填几个字段就能排版出一页纸简历：左侧填内容，右侧实时预览，可直接打印或存成 PDF">
      <style>{'@media print{body *{visibility:hidden}.resume-print,.resume-print *{visibility:visible}.resume-print{position:absolute;left:0;top:0;width:100%;box-shadow:none;border:none;margin:0;padding:24px}}'}</style>

      <Panel title="基本信息">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="姓名" inline><Input value={name} onChange={setName} ariaLabel="姓名" style={{ width: 130 }} /></Field>
          <Field label="求职意向" inline><Input value={job} onChange={setJob} ariaLabel="求职意向" style={{ width: 240 }} /></Field>
          <Field label="电话" inline><Input value={phone} onChange={setPhone} ariaLabel="电话" style={{ width: 160 }} /></Field>
          <Field label="邮箱" inline><Input value={email} onChange={setEmail} ariaLabel="邮箱" style={{ width: 200 }} /></Field>
          <Field label="城市" inline><Input value={city} onChange={setCity} ariaLabel="城市" style={{ width: 110 }} /></Field>
        </div>
        <div className="stack" style={{ gap: 10, marginTop: 12 }}>
          <span className="faint" style={{ fontSize: 12.5 }}>个人简介</span>
          <TextBox value={summary} onChange={setSummary} rows={3} mono={false} />
          <span className="faint" style={{ fontSize: 12.5 }}>技能（逗号分隔）</span>
          <TextBox value={skills} onChange={setSkills} rows={2} mono={false} />
          <span className="faint" style={{ fontSize: 12.5 }}>工作经历（每行：时间 | 公司 | 描述，描述可换行写在下一条）</span>
          <TextBox value={work} onChange={setWork} rows={6} mono={false} />
          <span className="faint" style={{ fontSize: 12.5 }}>教育背景（时间 | 学校 | 专业学历）</span>
          <TextBox value={edu} onChange={setEdu} rows={2} mono={false} />
        </div>
        <div className="row" style={{ gap: 10, marginTop: 12 }}>
          <Button onClick={print}>打印 / 存为 PDF</Button>
        </div>
      </Panel>

      <Panel title="预览">
        <div
          className="resume-print"
          style={{ background: '#ffffff', color: '#1f2937', padding: 28, borderRadius: 10, border: '1px solid var(--border)', maxWidth: 760 }}
        >
          <div style={{ borderBottom: '2px solid #6366f1', paddingBottom: 12, marginBottom: 16 }}>
            <div className="row" style={{ alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 26, letterSpacing: 1 }}>{name}</h1>
              <span style={{ color: '#4f46e5', fontSize: 14 }}>{job}</span>
            </div>
            <div style={{ marginTop: 8, fontSize: 12.5, color: '#64748b' }}>{phone} · {email} · {city}</div>
          </div>

          <section style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, color: '#4f46e5', margin: '0 0 6px' }}>个人简介</h2>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.9 }}>{summary}</p>
          </section>

          <section style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, color: '#4f46e5', margin: '0 0 8px' }}>工作经历</h2>
            {workLines.map((line, index) => (
              <div key={index} style={{ marginBottom: 10 }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: 10, fontSize: 13.5, fontWeight: 600 }}>
                  <span>{line.sub || line.left}</span>
                  <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: 12 }}>{line.sub ? line.left : ''}</span>
                </div>
                {line.body && <p style={{ margin: '4px 0 0', fontSize: 12.5, lineHeight: 1.9, color: '#475569' }}>{line.body}</p>}
              </div>
            ))}
          </section>

          <section style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, color: '#4f46e5', margin: '0 0 8px' }}>教育背景</h2>
            {eduLines.map((line, index) => (
              <div key={index} className="row" style={{ justifyContent: 'space-between', gap: 10, fontSize: 13, marginBottom: 4 }}>
                <span>{line.sub}　{line.body}</span>
                <span style={{ color: '#94a3b8', fontSize: 12 }}>{line.left}</span>
              </div>
            ))}
          </section>

          <section>
            <h2 style={{ fontSize: 14, color: '#4f46e5', margin: '0 0 8px' }}>技能</h2>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              {skillList.map((item) => (
                <span key={item} style={{ fontSize: 12, background: '#eef2ff', color: '#4338ca', borderRadius: 6, padding: '3px 8px' }}>{item}</span>
              ))}
            </div>
          </section>
        </div>
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5 }}>
          点「打印 / 存为 PDF」时浏览器只输出简历本身，选「另存为 PDF」即可得到 PDF 文件。
        </p>
      </Panel>
    </ToolLayout>
  )
}
