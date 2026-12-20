import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Group = 'feat' | 'fix' | 'perf' | 'refactor' | 'docs' | 'test' | 'chore' | 'other'

const GROUP_TITLE: Record<Group, string> = {
  feat: '新增功能',
  fix: '问题修复',
  perf: '性能优化',
  refactor: '代码重构',
  docs: '文档',
  test: '测试',
  chore: '构建与杂项',
  other: '其他变更',
}

const GROUP_ORDER: Group[] = ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'chore', 'other']

const classify = (subject: string): { group: Group; text: string; scope: string } => {
  const conventional = /^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/.exec(subject)
  if (conventional) {
    const type = conventional[1].toLowerCase()
    const map: Record<string, Group> = {
      feat: 'feat', feature: 'feat',
      fix: 'fix', bugfix: 'fix', hotfix: 'fix',
      perf: 'perf',
      refactor: 'refactor',
      docs: 'docs', doc: 'docs',
      test: 'test', tests: 'test',
      chore: 'chore', build: 'chore', ci: 'chore', deps: 'chore', style: 'chore',
    }
    return { group: map[type] ?? 'other', text: conventional[3].trim(), scope: (conventional[2] ?? '').trim() }
  }
  return { group: 'other', text: subject, scope: '' }
}

export default function ChangelogGenTool() {
  const [version, setVersion] = useState('1.4.0')
  const [date, setDate] = useState('2026-12-20')
  const [log, setLog] = useState(
    'feat(auth): 支持手机号验证码登录\nfix(ui): 修复移动端表格横向溢出\nperf(api): 列表接口改用游标分页\nrefactor(db): 抽出查询构造器\ndocs: 补充部署说明\nchore: 升级 vite 到 7.0\n修复文案错别字'
  )
  const [style, setStyle] = useState<'keep' | 'simple'>('keep')
  const toast = useToast()

  const parsed = useMemo(() => {
    const rows = log
      .split('\n')
      .map(l => l.trim().replace(/^[-*]\s*/, ''))
      .filter(Boolean)
      .map(classify)
    const groups = new Map<Group, typeof rows>()
    for (const r of rows) {
      const list = groups.get(r.group) ?? []
      list.push(r)
      groups.set(r.group, list)
    }
    return { rows, groups, count: rows.length }
  }, [log])

  const output = useMemo(() => {
    const lines: string[] = []
    if (style === 'keep') {
      lines.push('# Changelog')
      lines.push('')
      lines.push('本文件记录本项目所有值得注意的变更，格式参考 Keep a Changelog。')
      lines.push('')
      lines.push(`## [${version}] - ${date}`)
      lines.push('')
      for (const g of GROUP_ORDER) {
        const items = parsed.groups.get(g)
        if (!items?.length) continue
        lines.push(`### ${GROUP_TITLE[g]}`)
        lines.push('')
        for (const it of items) lines.push(`- ${it.scope ? `**${it.scope}**: ` : ''}${it.text}`)
        lines.push('')
      }
    } else {
      lines.push(`## v${version} (${date})`)
      lines.push('')
      for (const g of GROUP_ORDER) {
        const items = parsed.groups.get(g)
        if (!items?.length) continue
        lines.push(`- ${GROUP_TITLE[g]}：${items.map(i => i.text).join('；')}`)
      }
    }
    return lines.join('\n').trimEnd() + '\n'
  }, [parsed, version, date, style])

  return (
    <ToolLayout title="CHANGELOG 生成" description="把提交信息按类型归类，生成 Keep a Changelog 风格的版本记录。">
      <Panel title="版本信息">
        <div className="grid2">
          <Field label="版本号" hint="建议遵循 semver"><Input value={version} onChange={setVersion} ariaLabel="版本号" /></Field>
          <Field label="发布日期" hint="YYYY-MM-DD"><Input value={date} onChange={setDate} ariaLabel="日期" /></Field>
        </div>
        <Field label="输出风格">
          <Segmented
            value={style}
            onChange={v => setStyle(v as 'keep' | 'simple')}
            options={[
              { value: 'keep', label: 'Keep a Changelog' },
              { value: 'simple', label: '精简版' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="提交信息">
        <Field label="每行一条" hint="支持 Conventional Commits：feat(scope)、fix、perf、docs、chore 等前缀，无前缀归入「其他变更」">
          <TextBox value={log} onChange={setLog} rows={12} />
        </Field>
      </Panel>

      <Panel title="归类统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">{parsed.count} 条</span>
          {GROUP_ORDER.filter(g => parsed.groups.get(g)?.length).map(g => (
            <span key={g} className="chip mono">
              {GROUP_TITLE[g]} {parsed.groups.get(g)?.length}
            </span>
          ))}
        </div>
      </Panel>

      {parsed.count > 0 && (
        <Panel title="归类明细">
          <table className="data-table">
            <thead><tr><th>分组</th><th>范围</th><th>内容</th></tr></thead>
            <tbody>
              {parsed.rows.map((r, i) => (
                <tr key={i}>
                  <td className="mono">{GROUP_TITLE[r.group]}</td>
                  <td className="mono">{r.scope || '—'}</td>
                  <td>{r.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="生成内容"
        action={
          <Button
            onClick={() => {
              void copyText(output)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={output} rows={20} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>约定式提交（Conventional Commits）的 type 决定分组，scope 写在括号里并加粗显示。</li>
          <li>没有前缀的提交不会丢，统一归到「其他变更」，便于人工再挪到合适分组。</li>
          <li>Keep a Changelog 还建议写上「未发布」段落与比较链接，正式发版时补上即可。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
