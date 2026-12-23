import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { analyzeExplain, type ExplainResult } from './explain'

const SAMPLE_MYSQL = `+----+-------------+-------+------------+------+---------------+------+---------+------+--------+----------+------------------------------------+
| id | select_type | table | partitions | type | possible_keys | key  | key_len | ref  | rows   | filtered | Extra                              |
+----+-------------+-------+------------+------+---------------+------+---------+------+--------+----------+------------------------------------+
|  1 | SIMPLE      | users | NULL       | ALL  | idx_email     | NULL | NULL    | NULL | 482930 |    10.00 | Using where                        |
|  1 | SIMPLE      | o     | NULL       | ref  | idx_user      | idx_user | 8   | u.id |     12 |   100.00 | Using index condition; Using filesort |
+----+-------------+-------+------------+------+---------------+------+---------+------+--------+----------+------------------------------------+`

const SAMPLE_PG = `EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'paid' ORDER BY o.created_at DESC LIMIT 50;

                                          QUERY PLAN
----------------------------------------------------------------------------------------------
 Limit  (cost=98234.11..98234.24 rows=50 width=220) (actual time=812.331..812.402 rows=50 loops=1)
   ->  Sort  (cost=98234.11..99534.11 rows=520000 width=220) (actual time=812.328..812.379 rows=50 loops=1)
         Sort Key: o.created_at DESC
         Sort Method: external merge  Disk: 24896kB
         ->  Hash Join  (cost=18234.00..71234.00 rows=520000 width=220) (actual time=88.120..640.512 rows=512340 loops=1)
               Hash Cond: (o.user_id = u.id)
               ->  Seq Scan on orders o  (cost=0.00..48234.00 rows=520000 width=140) (actual time=0.021..380.221 rows=512340 loops=1)
                     Filter: ((status)::text = 'paid'::text)
                     Rows Removed by Filter: 487660
               ->  Hash  (cost=12000.00..12000.00 rows=48000 width=80) (actual time=87.900..87.901 rows=48000 loops=1)
                     ->  Seq Scan on users u  (cost=0.00..12000.00 rows=48000 width=80) (actual time=0.015..52.331 rows=48000 loops=1)
 Planning Time: 1.204 ms
 Execution Time: 813.772 ms`

const SAMPLE_SQLITE = `QUERY PLAN
|--SCAN TABLE orders
|--SEARCH TABLE users USING INTEGER PRIMARY KEY (rowid=?)
\`--USE TEMP B-TREE FOR ORDER BY`

export default function SqlExplainTool() {
  const [input, setInput] = useState(SAMPLE_MYSQL)
  const [result, setResult] = useState<ExplainResult | null>(null)
  const [error, setError] = useState('')
  const [onlyProblems, setOnlyProblems] = useState('off')
  const toast = useToast()

  const analyze = () => {
    setError('')
    try {
      setResult(analyzeExplain(input))
      toast('已解读执行计划', 'success')
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : '解读失败')
    }
  }

  const findings = result ? (onlyProblems === 'on' ? result.findings.filter((item) => item.level === 'high' || item.level === 'warn') : result.findings) : []

  return (
    <ToolLayout title="SQL 执行计划解读" description="把 EXPLAIN 输出翻译成「哪里慢、为什么慢、怎么改」，四种格式自动识别">
      <Panel title="执行计划输出">
        <TextBox value={input} onChange={setInput} rows={12} placeholder="粘贴 MySQL EXPLAIN 表格 / FORMAT=JSON / PostgreSQL 树 / SQLite 输出" />
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <Button onClick={analyze}>开始解读</Button>
          <Button variant="ghost" onClick={() => { setInput(SAMPLE_MYSQL); setResult(null); setError('') }}>MySQL 示例</Button>
          <Button variant="ghost" onClick={() => { setInput(SAMPLE_PG); setResult(null); setError('') }}>PostgreSQL 示例</Button>
          <Button variant="ghost" onClick={() => { setInput(SAMPLE_SQLITE); setResult(null); setError('') }}>SQLite 示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
      </Panel>

      {result && (
        <>
          <Panel
            title="结论"
            action={
              <div className="row">
                <Button variant="ghost" onClick={() => void copyText(`${result.summary}\n\n${result.findings.map((item) => `[${item.level}] ${item.title}：${item.detail}`).join('\n')}`).then((ok) => toast(ok ? '已复制结论' : '复制失败', ok ? 'success' : 'error'))}>
                  复制结论
                </Button>
              </div>
            }
          >
            <div className="row" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="chip">{result.format}</span>
              <span className={`chip ${result.score >= 80 ? 'chip-ok' : result.score >= 55 ? 'chip-warn' : ''}`}>评分 {result.score}/100</span>
              <span className="faint" style={{ fontSize: 13 }}>{result.summary}</span>
            </div>
            {result.notes.length > 0 && (
              <div className="faint mono" style={{ marginTop: 10, fontSize: 12, lineHeight: 1.8 }}>{result.notes.join('\n')}</div>
            )}
          </Panel>

          <Panel
            title="风险清单"
            action={
              <Field label="">
                <Select
                  value={onlyProblems}
                  onChange={setOnlyProblems}
                  options={[
                    { value: 'off', label: '显示全部' },
                    { value: 'on', label: '只看问题' },
                  ]}
                />
              </Field>
            }
          >
            {findings.length === 0 ? (
              <div className="faint" style={{ fontSize: 13 }}>没有发现明显问题{onlyProblems === 'on' ? '（可以切换成「显示全部」看看细节）' : ''}</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
                {findings.map((item, index) => (
                  <li key={`${item.title}-${index}`} style={{ marginBottom: 8 }}>
                    <span
                      className="chip"
                      style={{
                        marginRight: 8,
                        fontSize: 11,
                        color: item.level === 'high' ? '#b91c1c' : item.level === 'warn' ? '#b45309' : item.level === 'ok' ? '#15803d' : 'inherit',
                      }}
                    >
                      {item.level === 'high' ? '高风险' : item.level === 'warn' ? '关注' : item.level === 'ok' ? '良好' : '提示'}
                    </span>
                    <strong>{item.title}</strong>
                    <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>{item.detail}</div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="计划结构">
            <ul className="mono" style={{ margin: 0, paddingLeft: 0, listStyle: 'none', fontSize: 12, lineHeight: 1.9 }}>
              {result.steps.map((step, index) => (
                <li key={`${step.label}-${index}`} style={{ paddingLeft: step.depth * 18 }}>
                  <span style={{ color: 'var(--text-faint, #888)' }}>{step.depth > 0 ? '└ ' : ''}</span>
                  {step.label}
                  {step.detail && <span className="faint" style={{ marginLeft: 8 }}>{step.detail}</span>}
                </li>
              ))}
            </ul>
          </Panel>

          {result.rows.length > 0 && (
            <Panel title="原始表格">
              <div style={{ overflowX: 'auto' }}>
                <table className="mono" style={{ borderCollapse: 'collapse', fontSize: 12, whiteSpace: 'nowrap' }}>
                  <thead>
                    <tr>
                      {result.columns.map((column, index) => (
                        <th key={`${column}-${index}`} style={{ textAlign: 'left', padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex} style={{ padding: '4px 10px' }}>{cell || 'NULL'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          <Panel title="解释口径">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>判断依据是执行计划里的公开字段（type / key / rows / Extra / cost / actual rows），属于经验规则，不是数据库自身给出的诊断。</li>
              <li>「评分」用扣分制：高风险每条 -22，关注 -8，提示 -1，满分 100，只作为横向对比的粗略参考。</li>
              <li>行数估算偏差、扫描效率这类结论需要配合 EXPLAIN ANALYZE（PostgreSQL）或真实数据量来看，仅有预估时仅供参考。</li>
              <li>个别数据库版本的字段名不同（例如 MySQL 8 的 EXPLAIN ANALYZE 输出是树形文本），可能识别不到，此时建议用 FORMAT=JSON。</li>
            </ul>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
