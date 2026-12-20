import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Rule {
  path: string
  name: string
}

interface Match {
  rule: string
  params: Record<string, string>
  score: number
}

const compile = (rule: Rule) => {
  const segments = rule.path.split('/').filter(s => s !== '')
  const parts = segments.map(seg => {
    if (seg.startsWith(':')) return { kind: 'param' as const, key: seg.slice(1).replace(/\?$/, ''), optional: seg.endsWith('?') }
    if (seg === '*') return { kind: 'star' as const }
    return { kind: 'static' as const, value: seg }
  })
  return { ...rule, parts }
}

const matchPath = (rules: Rule[], path: string) => {
  const segments = path.split('?')[0].split('/').filter(s => s !== '')
  const out: Match[] = []
  for (const r of rules) {
    const compiled = compile(r)
    const params: Record<string, string> = {}
    let ok = true
    let i = 0
    let score = 0
    for (let p = 0; p < compiled.parts.length; p++) {
      const part = compiled.parts[p]
      if (part.kind === 'star') {
        params['*'] = segments.slice(i).join('/') || ''
        score += 1
        i = segments.length
        continue
      }
      const seg = segments[i]
      if (seg === undefined) {
        if (part.kind === 'param' && part.optional) {
          params[part.key] = ''
          continue
        }
        ok = false
        break
      }
      if (part.kind === 'static') {
        if (seg !== part.value) {
          ok = false
          break
        }
        score += 10
      } else {
        params[part.key] = seg
        score += 5
      }
      i++
    }
    if (ok && i < segments.length) ok = false
    if (ok) out.push({ rule: r.path + (r.name ? `  (${r.name})` : ''), params, score })
  }
  return out.sort((a, b) => b.score - a.score)
}

export default function RouteMatcherTool() {
  const [rules, setRules] = useState('/users/:id\n/users/:id/posts/:postId?\n/files/*\n/api/v1/users\n/about')
  const [path, setPath] = useState('/users/42/posts')
  const toast = useToast()

  const ruleList = useMemo<Rule[]>(
    () =>
      rules
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean)
        .map(l => {
          const m = /^(\S+)(?:\s+(.+))?$/.exec(l)
          return m ? { path: m[1], name: (m[2] ?? '').trim() } : { path: l, name: '' }
        }),
    [rules]
  )

  const matches = useMemo(() => matchPath(ruleList, path), [ruleList, path])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`路径：${path}`)
    lines.push(`规则数：${ruleList.length}`)
    lines.push('')
    if (!matches.length) {
      lines.push('没有规则匹配这条路径（预期会走 404）')
      return lines.join('\n')
    }
    lines.push(`匹配到 ${matches.length} 条规则，按具体度从高到低：`)
    matches.forEach((m, i) => {
      lines.push(`  ${i + 1}. ${m.rule}  得分 ${m.score}`)
      const keys = Object.entries(m.params)
      if (!keys.length) lines.push('     参数：无')
      else keys.forEach(([k, v]) => lines.push(`     ${k} = ${v === '' ? '(空)' : v}`))
    })
    lines.push('')
    lines.push('路由库通常取第一条匹配（或得分最高者），因此把静态路径写在动态路径之前更安全。')
    return lines.join('\n')
  }, [matches, path, ruleList])

  return (
    <ToolLayout title="路由路径匹配" description="用 :param、:param? 与 * 通配的路由模板测试路径，提取参数并按具体度排序。">
      <Panel title="请求路径">
        <Field label="要测试的路径" hint="查询串会被忽略">
          <input
            value={path}
            onChange={e => setPath(e.target.value)}
            aria-label="路径"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', fontFamily: 'var(--font-mono, monospace)' }}
          />
        </Field>
      </Panel>

      <Panel title="路由规则">
        <Field label="每行一条规则" hint="支持 /users/:id、/users/:id?、/files/*，可在路径后空格写备注名">
          <TextBox value={rules} onChange={setRules} rows={10} />
        </Field>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className={matches.length ? 'chip chip-ok mono' : 'chip mono'}>
            {matches.length ? `${matches.length} 条匹配` : '无匹配'}
          </span>
          <span className="chip mono">{ruleList.length} 条规则</span>
        </div>
      </Panel>

      {matches.length > 0 && (
        <Panel title="匹配明细">
          <table className="data-table">
            <thead><tr><th>#</th><th>规则</th><th>得分</th><th>参数</th></tr></thead>
            <tbody>
              {matches.map((m, i) => (
                <tr key={i}>
                  <td className="mono">{i + 1}</td>
                  <td className="mono">{m.rule}</td>
                  <td className="mono">{m.score}</td>
                  <td className="mono faint">
                    {Object.entries(m.params).map(([k, v]) => `${k}=${v || '(空)'}`).join(', ') || '—'}
                  </td>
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="语法说明">
        <table className="data-table">
          <thead><tr><th>写法</th><th>匹配</th><th>参数</th></tr></thead>
          <tbody>
            <tr><td className="mono">/users/42</td><td className="faint">静态段，必须完全相等</td><td>—</td></tr>
            <tr><td className="mono">/users/:id</td><td className="faint">任意单段</td><td>id=42</td></tr>
            <tr><td className="mono">/users/:id?</td><td className="faint">该段可有可无</td><td>id=(空)</td></tr>
            <tr><td className="mono">/files/*</td><td className="faint">剩余全部路径</td><td>*=a/b/c</td></tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>得分用于排序：静态段 10 分、参数段 5 分、通配 1 分，静态匹配更具体的规则优先。</li>
          <li>工具只做「是否能匹配 + 提取参数」，不解析正则约束（如 :id(\d+)），复杂约束请自行验证。</li>
          <li>末尾斜杠会被忽略，/users 与 /users/ 视为同一路径，与多数框架的默认行为一致。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
