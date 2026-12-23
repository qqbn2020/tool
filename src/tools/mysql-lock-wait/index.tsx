import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, TextBox } from '../../shared/components/Controls'
import { simulateLocks } from './locksim'

const SAMPLE = `T1: UPDATE accounts SET balance = balance - 100 WHERE id = 1
T2: UPDATE accounts SET balance = balance - 50 WHERE id = 2
T1: UPDATE accounts SET balance = balance + 100 WHERE id = 2
T2: UPDATE accounts SET balance = balance + 50 WHERE id = 1
T1: COMMIT
T2: COMMIT`

const STATUS_COLOR: Record<string, string> = {
  执行: '#15803d',
  无锁: '#64748b',
  等待: '#b45309',
  阻塞中: '#b45309',
  死锁回滚: '#dc2626',
  提交: '#0f766e',
  回滚: '#64748b',
  未识别: '#dc2626',
}

export default function MysqlLockWaitTool() {
  const [source, setSource] = useState(SAMPLE)
  const [pkColumn, setPkColumn] = useState('id')

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: simulateLocks(source, pkColumn) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '推演失败' }
    }
  }, [source, pkColumn])

  return (
    <ToolLayout title="MySQL 锁等待与死锁推演" description="按语句顺序推演谁卡住了谁，一眼看出死锁是哪两句 SQL 的顺序冲突">
      <Panel title="事务语句">
        <Field label="主键列名" inline>
          <Input value={pkColumn} onChange={setPkColumn} ariaLabel="主键列名" style={{ maxWidth: 160 }} />
        </Field>
        <div style={{ marginTop: 10 }}>
          <TextBox value={source} onChange={setSource} rows={10} mono placeholder={'每行一句，格式「T1: UPDATE t SET v=1 WHERE id=1」'} />
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
          支持 SELECT / SELECT ... FOR UPDATE / FOR SHARE / UPDATE / DELETE / INSERT / COMMIT / ROLLBACK
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="推演结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">语句 {result.data.statements.length} 句</span>
              <span className="chip chip-warn">锁等待 {result.data.lockWaits} 次</span>
              <span className="chip" style={{ color: '#fff', background: result.data.deadlocks.length ? '#dc2626' : '#15803d', border: 'none' }}>
                {result.data.deadlocks.length ? '死锁 ' + result.data.deadlocks.length + ' 次' : '无死锁'}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px', width: 46 }}>#</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px', width: 54 }}>事务</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>SQL</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>锁</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px', width: 110 }}>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.timeline.map((row, index) => (
                    <tr key={row.step + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px' }}>{row.step}</td>
                      <td className="mono" style={{ padding: '6px 8px' }}>{row.tx}</td>
                      <td className="mono" style={{ padding: '6px 8px', wordBreak: 'break-all' }}>{row.sql}</td>
                      <td className="faint" style={{ padding: '6px 8px', fontSize: 12 }}>{row.lockText}</td>
                      <td style={{ padding: '6px 8px', color: STATUS_COLOR[row.status] ?? undefined }}>
                        {row.status}
                        {row.blockedBy.length > 0 && row.status !== '死锁回滚' ? '（' + row.blockedBy.join(',') + '）' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {result.data.deadlocks.length > 0 && (
            <Panel title="死锁详情">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: 'var(--danger)' }}>
                {result.data.deadlocks.map((deadlock, index) => (
                  <li key={'deadlock-' + index}>
                    等待环：{deadlock.holdBy}；被回滚的事务：{deadlock.victim}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="优化建议">
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.data.advice.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Panel>

          <Panel title="推演局限">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.data.warnings.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Panel>
        </>
      ) : (
        <Panel title="推演失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>语句按「事务轮转」执行：先跑每个事务的第 1 句，再跑第 2 句，模拟真实并发下的交错。</li>
          <li>WHERE 只有「主键 = / &gt; / &gt;= / &lt; / &lt;= / BETWEEN / IN」能精确算锁范围；其他条件（如 <span className="mono">status='paid'</span>）一律近似为表级锁，因为没走索引时会锁住扫过的全部行。</li>
          <li>锁模型：UPDATE/DELETE/INSERT 与 <span className="mono">FOR UPDATE</span> 取 X 锁，<span className="mono">FOR SHARE</span> 取 S 锁，两个 S 不冲突。</li>
          <li>死锁判定 = 等待图成环；回滚策略简化为「后进入等待的事务」，真实 InnoDB 按修改行数选牺牲者。</li>
          <li>不建模插入意向锁、唯一键冲突、外键级联锁、意向锁与 MDL，也不区分 RC（无间隙锁）与 RR 的差异。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
