import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { analyzeQueue, formatDuration } from './queue'

export default function QueueDrainTool() {
  const [backlog, setBacklog] = useState('120000')
  const [produceRate, setProduceRate] = useState('200')
  const [consumeRatePerWorker, setConsumeRatePerWorker] = useState('30')
  const [workers, setWorkers] = useState('8')
  const [targetMinutes, setTargetMinutes] = useState('30')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: analyzeQueue({
          backlog: Number(backlog),
          produceRate: Number(produceRate),
          consumeRatePerWorker: Number(consumeRatePerWorker),
          workers: Number(workers),
          targetMinutes: Number(targetMinutes) || 0,
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [backlog, produceRate, consumeRatePerWorker, workers, targetMinutes])

  const maxSample = result.ok && result.data.samples.length ? Math.max(...result.data.samples.map((sample) => sample.backlog), 1) : 1

  return (
    <ToolLayout title="队列积压清空推算" description="看现在的消费能力到底够不够，多久能清零、还要加几个消费者">
      <Panel title="参数">
        <div className="grid2">
          <Field label="当前积压（条）">
            <Input value={backlog} onChange={setBacklog} ariaLabel="积压条数" />
          </Field>
          <Field label="生产速率（条/秒）">
            <Input value={produceRate} onChange={setProduceRate} ariaLabel="生产速率" />
          </Field>
          <Field label="单消费者处理速率（条/秒）">
            <Input value={consumeRatePerWorker} onChange={setConsumeRatePerWorker} ariaLabel="单消费者速率" />
          </Field>
          <Field label="消费者数量">
            <Input value={workers} onChange={setWorkers} ariaLabel="消费者数量" />
          </Field>
          <Field label="目标清空时间（分钟）" hint="留空或 0 表示不设目标">
            <Input value={targetMinutes} onChange={setTargetMinutes} ariaLabel="目标清空时间" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <span
                className="chip"
                style={{
                  color: '#fff',
                  border: 'none',
                  background: result.data.verdict === '能清空' ? '#15803d' : result.data.verdict === '刚好持平' ? '#b45309' : '#dc2626',
                }}
              >
                {result.data.verdict}
              </span>
              <span className="chip">净速率 {result.data.netRate} 条/秒</span>
              <span className="chip">清空耗时 {formatDuration(result.data.secondsToDrain)}</span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.9 }}>
              总消费能力 {Math.round(Number(consumeRatePerWorker) * Number(workers) * 100) / 100} 条/秒，生产 {produceRate} 条/秒；
              保平至少需要 <b>{result.data.workersToBreakEven}</b> 个消费者
              {result.data.workersForTarget !== null ? '，想在 ' + targetMinutes + ' 分钟内清空约需 ' + result.data.workersForTarget + ' 个' : ''}。
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          {result.data.samples.length > 0 && (
            <Panel title="积压趋势（按分钟采样）">
              <div className="row" style={{ alignItems: 'flex-end', gap: 6, height: 130 }}>
                {result.data.samples.map((sample) => (
                  <div key={sample.minute} style={{ flex: 1, textAlign: 'center' }}>
                    <div
                      style={{
                        height: Math.max(2, (sample.backlog / maxSample) * 96),
                        background: result.data.verdict === '能清空' ? '#0ea5e9' : '#dc2626',
                        opacity: 0.85,
                        borderRadius: 3,
                      }}
                      title={sample.minute + ' 分钟：' + sample.backlog.toLocaleString() + ' 条'}
                    />
                    <div className="faint" style={{ fontSize: 10 }}>{sample.minute}m</div>
                  </div>
                ))}
              </div>
              <div style={{ overflowX: 'auto', marginTop: 12 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr className="faint">
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>时间</th>
                      <th style={{ textAlign: 'right', padding: '6px 8px' }}>预计积压</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.data.samples.map((sample) => (
                      <tr key={sample.minute} style={{ borderTop: '1px solid var(--line)' }}>
                        <td className="mono" style={{ padding: '6px 8px' }}>{sample.minute} 分钟</td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{sample.backlog.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
          <li>净速率 = 消费者数 × 单消费者速率 − 生产速率；为正才能清空，清空时间 = 积压 ÷ 净速率。</li>
          <li>「保平需要几个」= ⌈生产速率 ÷ 单消费者速率⌉，这是下限，不留余量；实际建议再乘 1.3–1.5 应对突发。</li>
          <li>假设速率恒定、每条任务耗时相同；实际队列常有热点分区、单条超时、重复投递，清空会比算出来的更慢。</li>
          <li>没考虑消费者重启、限流、下游数据库瓶颈——扩容前先确认瓶颈是否在消费端。</li>
          <li>采样点最多 20 个，超过 12 小时的清空过程只给关键点，不画完整曲线。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
