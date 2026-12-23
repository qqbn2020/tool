import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { simulateBackoff, type Jitter } from './backoff'

const fmt = (ms: number): string => (ms >= 1000 ? (ms / 1000).toFixed(2) + ' s' : Math.round(ms) + ' ms')

export default function BackoffSimTool() {
  const [baseDelayMs, setBaseDelayMs] = useState('200')
  const [factor, setFactor] = useState('2')
  const [maxDelayMs, setMaxDelayMs] = useState('10000')
  const [maxRetries, setMaxRetries] = useState('5')
  const [jitter, setJitter] = useState<Jitter>('full')
  const [attemptCostMs, setAttemptCostMs] = useState('300')
  const [failRate, setFailRate] = useState('30')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: simulateBackoff({
          baseDelayMs: Number(baseDelayMs),
          factor: Number(factor),
          maxDelayMs: Number(maxDelayMs),
          maxRetries: Number(maxRetries),
          jitter,
          attemptCostMs: Number(attemptCostMs),
          failRate: Number(failRate),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [baseDelayMs, factor, maxDelayMs, maxRetries, jitter, attemptCostMs, failRate])

  return (
    <ToolLayout title="重试与退避策略模拟" description="配好退避参数，看清每次等多久、总共耗多久、抖动到底有没有用">
      <Panel title="策略参数">
        <div className="grid2">
          <Field label="初始延迟（ms）">
            <Input value={baseDelayMs} onChange={setBaseDelayMs} ariaLabel="初始延迟" />
          </Field>
          <Field label="倍数">
            <Input value={factor} onChange={setFactor} ariaLabel="倍数" />
          </Field>
          <Field label="延迟上限（ms）">
            <Input value={maxDelayMs} onChange={setMaxDelayMs} ariaLabel="延迟上限" />
          </Field>
          <Field label="最大重试次数">
            <Input value={maxRetries} onChange={setMaxRetries} ariaLabel="最大重试次数" />
          </Field>
          <Field label="抖动方式" hint="打散同时重试的客户端">
            <Select
              value={jitter}
              onChange={(value) => setJitter(value as Jitter)}
              options={[
                { value: 'none', label: '不抖动（固定间隔）' },
                { value: 'full', label: '满抖动（0 ~ 当前上限）' },
                { value: 'equal', label: '等抖动（一半 ~ 上限）' },
              ]}
            />
          </Field>
          <Field label="单次请求耗时（ms）">
            <Input value={attemptCostMs} onChange={setAttemptCostMs} ariaLabel="单次请求耗时" />
          </Field>
          <Field label="单次失败率（%）">
            <Input value={failRate} onChange={setFailRate} ariaLabel="失败率" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="总账">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip">纯等待 {fmt(result.data.totalWaitMs)}</span>
              <span className="chip">总计（含请求）{fmt(result.data.totalMs)}</span>
              <span className="chip chip-warn">无抖动最坏 {fmt(result.data.worstTotalMs)}</span>
              <span className="chip chip-ok">最终成功概率 {result.data.successByEnd}%</span>
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="每次重试时间线">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>第几次</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>等待</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>累计耗时</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>仍全失败的概率</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.rows.map((row) => (
                    <tr key={row.attempt} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px' }}>第 {row.attempt} 次重试</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{fmt(row.waitMs)}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{fmt(row.cumulativeMs)}</td>
                      <td className="mono faint" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.failSoFar}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>等待时间按 <span className="mono">min(初始延迟 × 倍数^(n-1), 上限)</span> 计算，再按所选抖动方式打散。</li>
          <li>抖动使用固定种子的伪随机数，同样输入永远得到同样结果，方便对比不同参数——真实运行时每次会不同。</li>
          <li>累计耗时 = 每次等待 + 每次请求耗时；请求耗时按固定值处理，不含网络抖动与排队。</li>
          <li>「最终成功概率」按每次失败独立、概率恒定估算：<span className="mono">1 - p^(n+1)</span>，真实系统里失败常常相关（下游挂了就一直挂）。</li>
          <li>只算时间账，不涉及熔断、令牌桶、并发上限等联动机制，也不做分布式重试去重。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
