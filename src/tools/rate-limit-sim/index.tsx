import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { simulateRateLimit, type Algorithm, type Pattern } from './ratelimit'

export default function RateLimitSimTool() {
  const [algorithm, setAlgorithm] = useState<Algorithm>('token')
  const [rate, setRate] = useState('100')
  const [burst, setBurst] = useState('50')
  const [pattern, setPattern] = useState<Pattern>('burst')
  const [durationSeconds, setDurationSeconds] = useState('20')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: simulateRateLimit({ algorithm, rate: Number(rate), burst: Number(burst), pattern, durationSeconds: Number(durationSeconds) }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '模拟失败' }
    }
  }, [algorithm, rate, burst, pattern, durationSeconds])

  const copyNginx = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.nginx)
    toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
  }

  const maxArrived = result.ok ? Math.max(...result.data.samples.map((sample) => sample.arrived), 1) : 1

  return (
    <ToolLayout title="限流算法模拟与 Nginx 参数" description="四种限流算法在突发流量下各放行多少，顺便算出 limit_req 的 rate 与 burst">
      <Panel title="参数">
        <Field label="算法">
          <Segmented
            value={algorithm}
            onChange={(value) => setAlgorithm(value)}
            options={[
              { value: 'token', label: '令牌桶' },
              { value: 'leaky', label: '漏桶' },
              { value: 'fixed', label: '固定窗口' },
              { value: 'sliding', label: '滑动窗口' },
            ]}
          />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="速率（每秒放行）">
            <Input value={rate} onChange={setRate} ariaLabel="限流速率" />
          </Field>
          <Field label="桶容量 / 突发额度">
            <Input value={burst} onChange={setBurst} ariaLabel="桶容量" />
          </Field>
          <Field label="流量模式">
            <Segmented
              value={pattern}
              onChange={(value) => setPattern(value)}
              options={[
                { value: 'steady', label: '平稳' },
                { value: 'burst', label: '开门突发' },
                { value: 'spiky', label: '随机抖动' },
              ]}
            />
          </Field>
          <Field label="模拟秒数">
            <Input value={durationSeconds} onChange={setDurationSeconds} ariaLabel="模拟秒数" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="模拟结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">到达 {result.data.totalArrived}</span>
              <span className="chip chip-ok">放行 {result.data.totalAdmitted}</span>
              <span className="chip" style={{ color: result.data.totalRejected ? 'var(--danger)' : undefined }}>
                拒绝 {result.data.totalRejected}（{result.data.rejectRate}%）
              </span>
              <span className="chip chip-warn">拒绝高峰在第 {result.data.peakRejectedSecond} 秒</span>
            </div>
            <div className="row" style={{ alignItems: 'flex-end', gap: 3, height: 130 }}>
              {result.data.samples.map((sample) => (
                <div key={sample.second} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: 96 }}>
                    <div
                      style={{
                        height: Math.max(1, (sample.admitted / maxArrived) * 96),
                        background: '#0ea5e9',
                        borderRadius: 2,
                      }}
                      title={sample.second + 's：到达 ' + sample.arrived + '，放行 ' + sample.admitted}
                    />
                  </div>
                  <div style={{ height: 2, background: sample.rejected ? '#dc2626' : 'transparent', marginTop: 1 }} />
                  {result.data.samples.length <= 30 && <div className="faint" style={{ fontSize: 9 }}>{sample.second}</div>}
                </div>
              ))}
            </div>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>蓝柱 = 放行数（相对峰值），下方红线 = 该秒有拒绝</div>
          </Panel>

          <Panel title="逐秒明细">
            <div style={{ overflowX: 'auto', maxHeight: 260, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>秒</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>到达</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>放行</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>拒绝</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.samples.map((sample) => (
                    <tr key={sample.second} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px' }}>{sample.second}s</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{sample.arrived}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#15803d' }}>{sample.admitted}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: sample.rejected ? 'var(--danger)' : undefined }}>{sample.rejected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Nginx 配置" action={<Button variant="ghost" onClick={() => void copyNginx()}>复制配置</Button>}>
            <ResultBox value={result.data.nginx} rows={12} />
            <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.data.explanation.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Panel>

          {result.data.warnings.length > 0 && (
            <Panel title="风险提示">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9, color: 'var(--danger)' }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      ) : (
        <Panel title="模拟失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>令牌桶：每秒补 rate 个令牌、上限 burst，突发能一次性用完；漏桶：请求排队，队列满即拒绝，出口恒定。</li>
          <li>固定窗口按自然秒重置计数；滑动窗口记录秒级时间戳，内存随流量增长。</li>
          <li>模拟粒度为 1 秒，随机抖动用固定种子，同样参数结果稳定可复现（真实流量每次不同）。</li>
          <li>Nginx 的 <span className="mono">limit_req</span> 语义是「漏桶」：<span className="mono">rate</span> 是每秒放行数，<span className="mono">burst</span> 是允许排队的请求数。</li>
          <li>不模拟多实例共享限流、Redis 分布式限流与客户端重试放大效应。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
