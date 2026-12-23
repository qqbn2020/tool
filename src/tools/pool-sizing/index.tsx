import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { sizePool } from './pool'

export default function PoolSizingTool() {
  const [qps, setQps] = useState('1500')
  const [avgLatencyMs, setAvgLatencyMs] = useState('18')
  const [p99LatencyMs, setP99LatencyMs] = useState('180')
  const [maxWaitMs, setMaxWaitMs] = useState('50')
  const [memoryPerConnectionKb, setMemoryPerConnectionKb] = useState('512')
  const [serverMaxConnections, setServerMaxConnections] = useState('500')
  const [instances, setInstances] = useState('4')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: sizePool({
          qps: Number(qps),
          avgLatencyMs: Number(avgLatencyMs),
          p99LatencyMs: Number(p99LatencyMs),
          maxWaitMs: Number(maxWaitMs),
          memoryPerConnectionKb: Number(memoryPerConnectionKb),
          serverMaxConnections: Number(serverMaxConnections) || 0,
          instances: Number(instances),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [qps, avgLatencyMs, p99LatencyMs, maxWaitMs, memoryPerConnectionKb, serverMaxConnections, instances])

  return (
    <ToolLayout title="连接池容量估算" description="用利特尔法则按 QPS 和响应时间算出该开多大连接池，并检查会不会撑爆数据库">
      <Panel title="参数">
        <div className="grid2">
          <Field label="QPS">
            <Input value={qps} onChange={setQps} ariaLabel="QPS" />
          </Field>
          <Field label="平均响应时间（ms）">
            <Input value={avgLatencyMs} onChange={setAvgLatencyMs} ariaLabel="平均响应时间" />
          </Field>
          <Field label="P99 响应时间（ms）">
            <Input value={p99LatencyMs} onChange={setP99LatencyMs} ariaLabel="P99 响应时间" />
          </Field>
          <Field label="可接受排队（ms）">
            <Input value={maxWaitMs} onChange={setMaxWaitMs} ariaLabel="可接受排队" />
          </Field>
          <Field label="单连接内存（KB）">
            <Input value={memoryPerConnectionKb} onChange={setMemoryPerConnectionKb} ariaLabel="单连接内存" />
          </Field>
          <Field label="下游最大连接数" hint="MySQL max_connections，留空表示不校验">
            <Input value={serverMaxConnections} onChange={setServerMaxConnections} ariaLabel="下游最大连接数" />
          </Field>
          <Field label="应用实例数">
            <Input value={instances} onChange={setInstances} ariaLabel="实例数" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="建议池大小">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip chip-ok">每实例 {result.data.recommendedMin}–{result.data.recommendedMax}</span>
              <span className="chip">总连接 {result.data.totalConnections}</span>
              <span className="chip">内存约 {result.data.memoryMb} MB</span>
              <span className="chip">平均占用 {result.data.utilizationAtAvg}%</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <tbody>
                  {[
                    ['理论并发（全站，平均口径）', result.data.totalConcurrency + ' 个'],
                    ['理论并发（每实例平均）', result.data.theoreticalConcurrency + ' 个'],
                    ['长尾并发（每实例，P99 口径）', result.data.tailConcurrency + ' 个'],
                    ['推荐下限（每实例平均 × 1.2）', String(result.data.recommendedMin)],
                    ['推荐上限（覆盖长尾 × 1.1）', String(result.data.recommendedMax)],
                  ].map(([label, value]) => (
                    <tr key={label} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="faint" style={{ padding: '8px 10px' }}>{label}</td>
                      <td className="mono" style={{ padding: '8px 10px' }}>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="算账过程">
            <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 2 }}>
              {result.data.explanation.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
          </Panel>

          {(result.data.queueWarn || result.data.serverIssue) && (
            <Panel title="风险提示">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.queueWarn && <li style={{ color: 'var(--danger)' }}>{result.data.queueWarn}</li>}
                {result.data.serverIssue && <li style={{ color: 'var(--danger)' }}>{result.data.serverIssue}</li>}
              </ul>
            </Panel>
          )}

          {result.data.warnings.length > 0 && (
            <Panel title="其他提醒">
              <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>核心公式是利特尔法则：<span className="mono">并发 = 到达速率 × 平均停留时间</span>，也就是「同时有多少请求正握着连接」。</li>
          <li>推荐下限按平均并发的 1.2 倍、上限按「平均值×1.5 与 P99×1.1 取大」，属于经验值，不是理论最优。</li>
          <li>QPS 要填「打到这个池上的请求量」，不是全站 QPS；一个请求如果查三次库，实际连接需求要乘 3。</li>
          <li>内存按「总连接 × 单连接内存」粗算，MySQL 侧还有每连接的排序/临时表缓冲，真实占用通常更高。</li>
          <li>不模拟排队论（M/M/c），也不预测超时比例；排队是否可接受还要看调用方超时与重试策略。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
