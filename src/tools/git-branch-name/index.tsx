import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

const TYPES = [
  { value: 'feat', label: 'feat · 新功能' },
  { value: 'fix', label: 'fix · 修复' },
  { value: 'hotfix', label: 'hotfix · 线上紧急修复' },
  { value: 'refactor', label: 'refactor · 重构' },
  { value: 'perf', label: 'perf · 性能' },
  { value: 'docs', label: 'docs · 文档' },
  { value: 'test', label: 'test · 测试' },
  { value: 'chore', label: 'chore · 杂项' },
  { value: 'release', label: 'release · 发布' },
]

const slugify = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    // 中文分支名虽然 git 支持，但跨平台工具链容易乱码，用拼音式英文更稳；这里保留中文但提示
    .slice(0, 50)

export default function GitBranchNameTool() {
  const [type, setType] = useState('feat')
  const [ticket, setTicket] = useState('PROJ-1024')
  const [title, setTitle] = useState('用户中心 增加 导出 CSV')
  const [author, setAuthor] = useState('')

  const out = useMemo(() => {
    const slug = slugify(title)
    const parts = [type]
    if (ticket.trim()) parts.push(ticket.trim().toUpperCase())
    if (slug) parts.push(slug)
    if (author.trim()) parts.push(slugify(author))
    const branch = parts.join('/')
    const issues: string[] = []
    if (!slug) issues.push('标题为空，分支名会缺少语义')
    if (/[\u4e00-\u9fa5]/.test(branch)) issues.push('含中文：Git 支持，但 CI、URL、部分 GUI 工具可能转义')
    if (branch.length > 60) issues.push(`长度 ${branch.length}，超过 60 容易在终端被截断`)
    if (/\.\.|\/\/|@\{|~|\^|:|\?|\*|\[|\\|\s/.test(branch)) issues.push('含 Git 禁止或易出问题的字符')
    if (branch.endsWith('.lock')) issues.push('不能以 .lock 结尾')
    return {
      branch,
      issues,
      text: `git switch -c ${branch}
# 或从远端拉取同名分支
git push -u origin ${branch}

分支名：${branch}
长度：${branch.length} 字符`,
    }
  }, [author, ticket, title, type])

  return (
    <ToolLayout title="Git 分支名生成" description="统一成 type/TICKET-slug 的格式，好处是 CI 能按前缀跑不同流水线、Code Review 也能一眼看出改动性质">
      <Panel title="组成">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="类型" inline>
            <Select value={type} onChange={setType} options={TYPES} ariaLabel="类型" />
          </Field>
          <Field label="单号" inline hint="没有可留空">
            <Input value={ticket} onChange={setTicket} ariaLabel="单号" style={{ width: 150 }} />
          </Field>
          <Field label="标题" inline hint="会转成小写短横线">
            <Input value={title} onChange={setTitle} ariaLabel="标题" style={{ minWidth: 300 }} />
          </Field>
          <Field label="作者后缀" inline hint="可选">
            <Input value={author} onChange={setAuthor} ariaLabel="作者" style={{ width: 130 }} />
          </Field>
        </div>
      </Panel>

      <Panel title="分支名">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <div className="chip chip-ok mono" style={{ fontSize: 15 }}>{out.branch}</div>
          <div className="chip mono">{out.branch.length} 字符</div>
          {out.issues.length > 0 && <div className="chip" style={{ color: 'var(--warning)' }}>{out.issues.length} 条提示</div>}
        </div>
        <ResultBox value={out.text} rows={8} />
        {out.issues.length > 0 && (
          <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
            {out.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="命名约定参考">
        <table className="data-table">
          <tbody>
            <tr><td className="mono" style={{ width: 260 }}>feat/PROJ-1024/export-csv</td><td>新功能的常规写法</td></tr>
            <tr><td className="mono">fix/PROJ-1024/login-timeout</td><td>修复缺陷</td></tr>
            <tr><td className="mono">hotfix/2026-12-20-payment</td><td>线上紧急修复，常带日期</td></tr>
            <tr><td className="mono">release/1.8.0</td><td>发布分支，只允许 cherry-pick</td></tr>
            <tr><td className="mono">chore/bump-deps</td><td>杂项，可不带单号</td></tr>
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          分支删除后想找回：<span className="mono">git reflog</span> 里通常还留着提交链，<span className="mono">git switch -c 名字 提交号</span> 即可恢复。
        </p>
      </Panel>
    </ToolLayout>
  )
}
