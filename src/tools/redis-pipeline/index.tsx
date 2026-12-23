import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { analyzePipeline } from './pipeline'

export default function RedisPipelineTool() {
  const [keys, setKeys] = useState('100')
  const [rttMs, setRttMs] = useState('0.3')
  const [execUs, setExecUs] = useState('40')
  const [batchSize, setBatchSize] = useState('100')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: analyzePipeline({ keys: Number(keys), rttMs: Number(rttMs), execUs: Number(execUs), batchSize: Number(batchSize) }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [keys, rttMs, execUs, batchSize])

  const copyCode = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.code)
    toast(ok ? '已复制代码' : '复制失败', ok ? 'success' : 'error')
  }

  const maxMs = result.ok ? Math.max(...result.data.plans.map((plan) => plan.totalMs)) : 1

  return (
    <ToolLayout title="Redis 批量读取收益计算" description="每个 key 一次往返到底要多少毫秒，pipeline 与 MGET 能省下多少">
      <Panel title="参数">
        <div className="grid2">
          <Field label="key 数量">
            <Input value={keys} onChange={setKeys} ariaLabel="key 数量" />
          </Field>
          <Field label="网络 RTT（ms）" hint="同机房 0.1–0.5，跨机房 1+">
            <Input value={rttMs} onChange={setRttMs} ariaLabel="RTT" />
          </Field>
          <Field label="单命令执行耗时（µs）">
            <Input value={execUs} onChange={setExecUs} ariaLabel="执行耗时" />
          </Field>
          <Field label="pipeline 每批命令数">
            <Input value={batchSize} onChange={setBatchSize} ariaLabel="批量大小" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="耗时对比">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <span className="chip">循环单条 {result.data.sequentialMs} ms</span>
              <span className="chip chip-ok">pipeline {result.data.pipelineMs} ms</span>
              <span className="chip chip-warn">提速 {result.data.speedup}×</span>
            </div>
            {result.data.plans.map((plan) => (
              <div key={plan.label} style={{ marginBottom: 10 }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                  <span>{plan.label}</span>
                  <span className="mono">{plan.totalMs} ms · {plan.roundTrips} 次往返</span>
                </div>
                <div style={{ height: 8, background: 'var(--line)', borderRadius: 4, marginTop: 4 }}>
                  <div
                    style={{
                      width: Math.max(2, (plan.totalMs / maxMs) * 100) + '%',
                      height: '100%',
                      borderRadius: 4,
                      background: plan.label.includes('循环') ? '#dc2626' : plan.label.includes('MGET') ? '#15803d' : '#0ea5e9',
                    }}
                  />
                </div>
                <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>{plan.note}</div>
              </div>
            ))}
          </Panel>

          <Panel title="PHP 写法" action={<Button variant="ghost" onClick={() => void copyCode()}>复制代码</Button>}>
            <ResultBox value={result.data.code} rows={16} />
          </Panel>

          <Panel title="注意事项">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.data.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>模型极简：总耗时 = 往返次数 × RTT + 命令数 × 单命令执行时间；真实环境还有连接建立、序列化、客户端缓冲区复制。</li>
          <li>MGET 只能用于同类型（都是 String）的 key，且 key 必须同 slot 才能在集群下一条命令搞定。</li>
          <li>Redis Cluster 下 pipeline 需要按 slot 分组，跨 slot 的批命令会报 CROSSSLOT。</li>
          <li>不估算带宽占用与响应体大小，也不考虑 Redis 单线程被大命令阻塞的影响。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
