import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

interface Rule {
  find: string
  replace: string
  regex: boolean
  hits: number
  error: string
}

function splitRule(line: string) {
  const arrow = line.match(/^(.*?)\s*(?:=>|->)\s*([\s\S]*)$/)
  if (arrow) return { find: arrow[1], replace: arrow[2] }
  const tab = line.split('\t')
  if (tab.length >= 2) return { find: tab[0], replace: tab.slice(1).join('\t') }
  return { find: line, replace: '' }
}

export default function ReplaceRulesTool() {
  const [text, setText] = useState('邮箱：zhang@example.com，电话：138-0000-0000\n备用邮箱：li@example.org')
  const [rulesText, setRulesText] = useState('(\\w+)@(\\w+)\\.(\\w+) => $1[at]$2.$3\n138-0000-0000 => 138****0000')
  const [useRegex, setUseRegex] = useState('on')
  const [caseSensitive, setCaseSensitive] = useState('on')

  const result = useMemo(() => {
    const lines = rulesText.split('\n').filter(line => line.trim() !== '')
    const rules: Rule[] = []
    let output = text
    for (const line of lines) {
      const { find, replace } = splitRule(line)
      if (!find) continue
      const flags = caseSensitive === 'on' ? 'g' : 'gi'
      if (useRegex === 'on') {
        try {
          const regex = new RegExp(find, flags)
          const hits = (output.match(regex) ?? []).length
          output = output.replace(regex, replace)
          rules.push({ find, replace, regex: true, hits, error: '' })
        } catch (error) {
          rules.push({ find, replace, regex: true, hits: 0, error: error instanceof Error ? error.message : String(error) })
        }
      } else {
        const safe = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const regex = new RegExp(safe, flags)
        const hits = (output.match(regex) ?? []).length
        output = output.replace(regex, replace)
        rules.push({ find, replace, regex: false, hits, error: '' })
      }
    }
    return { rules, output, total: rules.reduce((sum, rule) => sum + rule.hits, 0) }
  }, [text, rulesText, useRegex, caseSensitive])

  const diffRows = useMemo(() => {
    const before = text.split('\n')
    const after = result.output.split('\n')
    const rows: Array<{ index: number; before: string; after: string }> = []
    const max = Math.max(before.length, after.length)
    for (let i = 0; i < max; i++) rows.push({ index: i + 1, before: before[i] ?? '', after: after[i] ?? '' })
    return rows
  }, [text, result.output])

  const changed = diffRows.filter(row => row.before !== row.after).length

  return (
    <ToolLayout
      title="批量查找替换"
      description="一次写好几条替换规则按顺序执行，用 $1 引用捕获组，逐条看命中了几次"
    >
      <Panel title="原文">
        <Field label="待处理文本">
          <TextBox value={text} onChange={setText} rows={6} />
        </Field>
      </Panel>

      <Panel title="替换规则">
        <Field label="每行一条：查找 => 替换" hint="也支持「查找 -> 替换」或制表符分隔；正则模式下可用 $1 $2 引用捕获组">
          <TextBox value={rulesText} onChange={setRulesText} rows={6} placeholder="(\\d{3})-(\\d{4}) => $1-****" />
        </Field>
        <div className="grid2">
          <Field label="模式">
            <Segmented
              value={useRegex}
              onChange={setUseRegex}
              options={[
                { value: 'on', label: '正则' },
                { value: 'off', label: '纯文本' },
              ]}
            />
          </Field>
          <Field label="大小写">
            <Segmented
              value={caseSensitive}
              onChange={setCaseSensitive}
              options={[
                { value: 'on', label: '区分' },
                { value: 'off', label: '忽略' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="执行情况" action={<span className="chip">共命中 {result.total} 处</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>查找</th>
              <th>替换为</th>
              <th>命中</th>
            </tr>
          </thead>
          <tbody>
            {result.rules.map((rule, index) => (
              <tr key={index}>
                <td className="faint">{index + 1}</td>
                <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                  {rule.find}
                </td>
                <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                  {rule.replace || '（删除）'}
                </td>
                <td className="mono" style={{ color: rule.error ? 'var(--danger)' : undefined }}>
                  {rule.error ? '正则错误' : rule.hits}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.rules.some(rule => rule.error) && (
          <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 6 }}>
            {result.rules
              .filter(rule => rule.error)
              .map(rule => `${rule.find}：${rule.error}`)
              .join('；')}
          </div>
        )}
      </Panel>

      <Panel title="替换结果">
        <ResultBox value={result.output} rows={8} />
      </Panel>

      <Panel title="逐行对比" action={<span className="chip">{changed} 行有变化</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>行</th>
              <th>替换前</th>
              <th>替换后</th>
            </tr>
          </thead>
          <tbody>
            {diffRows.map(row => (
              <tr key={row.index} style={{ background: row.before !== row.after ? 'var(--surface-2)' : undefined }}>
                <td className="faint">{row.index}</td>
                <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                  {row.before || ' '}
                </td>
                <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>
                  {row.after || ' '}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>规则按从上到下依次执行，后一条作用在前一条的结果上，顺序会影响最终效果。</li>
          <li>纯文本模式里的点号、星号、括号都按字面处理，不需要手动转义。</li>
          <li>正则替换用 `$&` 代表整个匹配、`$1` 代表第一个捕获组，`$1` 不存在时为字面量。</li>
          <li>要删掉整行可匹配 `^.*关键词.*$` 并替换为空，再配合空行合并规则清理残留。</li>
          <li>替换前先看「执行情况」的命中数，0 命中通常是写法不匹配，而不是内容不存在。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
