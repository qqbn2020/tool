import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { useToast } from '../../shared/components/Toast'
import { Field, TextBox, Button, ResultBox, Select, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'

const TYPES = [
  ['feat', '新功能'],
  ['fix', '修复缺陷'],
  ['docs', '文档'],
  ['style', '格式（不影响逻辑）'],
  ['refactor', '重构'],
  ['perf', '性能优化'],
  ['test', '测试'],
  ['build', '构建 / 依赖'],
  ['ci', 'CI 配置'],
  ['chore', '杂项'],
  ['revert', '回滚'],
]

export default function CommitMsgTool() {
  const [type, setType] = useState('feat')
  const [scope, setScope] = useState('tools')
  const [subject, setSubject] = useState('新增 JWT 生成与 PKCE 工具')
  const [body, setBody] = useState('')
  const [footer, setFooter] = useState('')
  const [breaking, setBreaking] = useState('')
  const toast = useToast()

  const msg = useMemo(() => {
    const head = `${type}${scope.trim() ? `(${scope.trim()})` : ''}${breaking.trim() ? '!' : ''}: ${subject.trim()}`
    const parts = [head]
    if (breaking.trim()) parts.push(`BREAKING CHANGE: ${breaking.trim()}`)
    if (body.trim()) parts.push(body.trim())
    if (footer.trim()) parts.push(footer.trim())
    return parts.join('\n\n')
  }, [type, scope, subject, body, footer, breaking])

  const issues = useMemo(() => {
    const list: string[] = []
    const sub = subject.trim()
    if (!sub) list.push('subject 不能为空')
    if (sub && sub.length > 72) list.push(`subject 有 ${sub.length} 个字符，建议 ≤ 72`)
    if (/^[A-Z]/.test(sub) && /[a-z]/.test(sub)) list.push('subject 建议小写开头（中文可忽略）')
    if (/[。.!！]$/.test(sub)) list.push('subject 结尾不要加句号')
    if (sub.startsWith('add ') || sub.startsWith('fix bug')) list.push('避免 "add xxx" 这类空泛表达，直接说做了什么')
    if (scope && /[^a-z0-9\-_/]/.test(scope)) list.push('scope 建议只用小写字母、数字、- _ /')
    if (msg.split('\n')[0].length > 100) list.push('首行超过 100 字符，很多工具会截断显示')
    return list
  }, [subject, scope, msg])

  return (
    <ToolLayout title="提交信息生成器" description="按 Conventional Commits 拼一行规范标题，changelog 与版本号才有得自动生成">
      <Panel title="填写">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="type" inline>
            <Select value={type} onChange={setType} options={TYPES.map(([value, label]) => ({ value, label: `${value} · ${label}` }))} ariaLabel="类型" />
          </Field>
          <Field label="scope（可空）" inline>
            <Input value={scope} onChange={setScope} ariaLabel="scope" />
          </Field>
          <Field label="破坏性变更（填了会加 !）" inline>
            <Input value={breaking} onChange={setBreaking} ariaLabel="破坏性变更" />
          </Field>
        </div>
        <Field label="subject" hint="一句话说清改了什么，动词开头，不加句号">
          <Input value={subject} onChange={setSubject} ariaLabel="标题" />
        </Field>
        <div className="grid2" style={{ gap: 12 }}>
          <Field label="正文（可选）" hint="为什么改、影响什么">
            <TextBox value={body} onChange={setBody} rows={4} placeholder="一行一点，用 - 开头" />
          </Field>
          <Field label="脚注（可选）" hint="Closes #12 / Refs #34">
            <TextBox value={footer} onChange={setFooter} rows={4} placeholder="Closes #12" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="提交信息"
        action={
          <Button
            variant="ghost"
            disabled={!subject.trim()}
            onClick={() => copyText(msg).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={msg} rows={8} />
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => copyText(`git commit -m "${msg.split('\n')[0]}"`).then((ok) => toast(ok ? '已复制命令' : '复制失败', ok ? 'success' : 'error'))}>
            复制 git commit 命令
          </Button>
        </div>
      </Panel>

      <Panel title={`检查 · ${issues.length ? `${issues.length} 条建议` : '通过'}`}>
        {issues.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--success)', fontSize: 13.5 }}>符合 Conventional Commits 约定</p>
        ) : (
          <div className="stack" style={{ gap: 6 }}>
            {issues.map((issue) => (
              <div key={issue} style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--warning)' }}>· {issue}</div>
            ))}
          </div>
        )}
        <p className="faint" style={{ marginTop: 12, lineHeight: 1.8 }}>
          type 决定 changelog 的分类，feat 与 fix 会进版本说明；带 <code className="mono">!</code> 或
          <code className="mono">BREAKING CHANGE:</code> 的提交会让 semantic-release 升 major。
        </p>
      </Panel>
    </ToolLayout>
  )
}
