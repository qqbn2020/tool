import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planCapacity } from './capacity'

export default function ServerCapacityPlanTool() {
  const [peakQps, setPeakQps] = useState('500')
  const [avgLatencyMs, setAvgLatencyMs] = useState('120')
  const [cpuMsPerRequest, setCpuMsPerRequest] = useState('18')
  const [coresPerNode, setCoresPerNode] = useState('8')
  const [targetUtilization, setTargetUtilization] = useState('0.65')
  const [redundancy, setRedundancy] = useState('1.5')
  const [responseKb, setResponseKb] = useState('40')
  const [dbQueriesPerRequest, setDbQueriesPerRequest] = useState('6')
  const [dbMsPerQuery, setDbMsPerQuery] = useState('3')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planCapacity({
          peakQps: Number(peakQps),
          avgLatencyMs: Number(avgLatencyMs),
          cpuMsPerRequest: Number(cpuMsPerRequest),
          coresPerNode: Number(coresPerNode),
          targetUtilization: Number(targetUtilization),
          redundancy: Number(redundancy),
          responseKb: Number(responseKb),
          dbQueriesPerRequest: Number(dbQueriesPerRequest),
          dbMsPerQuery: Number(dbMsPerQuery),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [peakQps, avgLatencyMs, cpuMsPerRequest, coresPerNode, targetUtilization, redundancy, responseKb, dbQueriesPerRequest, dbMsPerQuery])

  return (
    <ToolLayout title="服务器容量规划" description="峰值 QPS 到底要几台机器、多少核、多大带宽，一次算清">
      <Panel title="流量与延迟">
        <div className="grid2">
          <Field label="峰值 QPS" hint="不是日均，是秒杀/整点那几秒">
            <Input value={peakQps} onChange={setPeakQps} ariaLabel="峰值 QPS" />
          </Field>
          <Field label="平均响应时间（ms）" hint="含 DB、RPC、序列化全过程">
            <Input value={avgLatencyMs} onChange={setAvgLatencyMs} ariaLabel="平均响应时间" />
          </Field>
          <Field label="单请求 CPU 时间（ms）" hint="压测工具里看 CPU time，不是 wall time">
            <Input value={cpuMsPerRequest} onChange={setCpuMsPerRequest} ariaLabel="单请求 CPU 时间" />
          </Field>
          <Field label="平均响应体（KB）">
            <Input value={responseKb} onChange={setResponseKb} ariaLabel="响应体大小" />
          </Field>
        </div>
      </Panel>

      <Panel title="机器与余量">
        <div className="grid2">
          <Field label="单机核数">
            <Input value={coresPerNode} onChange={setCoresPerNode} ariaLabel="单机核数" />
          </Field>
          <Field label="目标 CPU 利用率（0~1）" hint="60~70% 最稳，80% 以上排队延迟陡增">
            <Input value={targetUtilization} onChange={setTargetUtilization} ariaLabel="目标利用率" />
          </Field>
          <Field label="冗余系数" hint="1.5 = 留 50% 余量">
            <Input value={redundancy} onChange={setRedundancy} ariaLabel="冗余系数" />
          </Field>
          <Field label="单请求 DB 查询次数">
            <Input value={dbQueriesPerRequest} onChange={setDbQueriesPerRequest} ariaLabel="DB 查询次数" />
          </Field>
          <Field label="单查询平均耗时（ms）">
            <Input value={dbMsPerQuery} onChange={setDbMsPerQuery} ariaLabel="单查询耗时" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="规划结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#1d4ed8', border: 'none' }}>
                并发 {Math.round(result.data.concurrency)}
              </span>
              <span className="chip">单机 {Math.round(result.data.qpsPerNode)} QPS</span>
              <span className="chip chip-warn">需要 {result.data.nodes} 台</span>
              <span className="chip">{result.data.survivesNodeLoss ? '可扛单机故障' : '挂一台就顶不住'}</span>
              <span className="chip">带宽 {result.data.bandwidthMbps.toFixed(0)} Mbps</span>
              <span className="chip">DB {Math.round(result.data.dbQps).toLocaleString()} QPS</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>并发（Little 定律）</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.concurrency.toFixed(1)}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>QPS × 延迟(s)</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>CPU 需求 / 供给</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.cpuDemand.toFixed(2)} / {result.data.cpuSupply}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>核，实际利用率 {(result.data.cpuDemand / Math.max(1, result.data.cpuSupply) * 100).toFixed(0)}%</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>DB 耗时占比</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(result.data.dbTimeShare * 100).toFixed(0)}%</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>超过 70% 说明瓶颈在数据库，扩应用无效</td>
                </tr>
              </tbody>
            </table>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="容量阶梯（不同冗余下的机器数）">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>冗余系数</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>机器数</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>可承载 QPS</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>挂一台后</th>
                </tr>
              </thead>
              <tbody>
                {[1, 1.2, 1.5, 2, 3].map((factor) => {
                  const nodes = Math.max(1, Math.ceil((Number(peakQps) * factor) / Math.max(0.0001, result.data.qpsPerNode)))
                  return (
                    <tr key={factor} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>{factor}×</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{nodes}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.round(nodes * result.data.qpsPerNode)}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                        {nodes > 1 ? Math.round((nodes - 1) * result.data.qpsPerNode) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>并发用 Little 定律：<span className="mono">并发 = QPS × 响应时间</span>。这是稳态值，瞬时突发会更高，所以要冗余系数。</li>
          <li>单机 QPS 由「每请求 CPU 时间」反推，而不是拍脑袋给个「单机 1000 QPS」。CPU time 要从压测工具或 profiling 里取真实值。</li>
          <li>目标利用率超过 80% 后，排队延迟按 1/(1−ρ) 增长，任何小抖动都会雪崩，生产建议 60~70%。</li>
          <li>带宽只算响应体，不含请求体、TLS 开销与重传；实际按算出的值 × 1.3 备带宽。</li>
          <li>不含外部依赖容量（Redis、MQ、第三方 API 限流）与连接数上限（PHP-FPM、MySQL max_connections）；DB 侧请另用连接池工具核算。</li>
          <li>多可用区部署时"可承载"要按每区独立算，跨区流量与延迟会改写结论。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
