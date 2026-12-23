import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { tuneNginx } from './nginx'

const VERDICT_COLOR: Record<string, string> = { 余量充足: '#15803d', 偏紧: '#b45309', 不够: '#dc2626' }

export default function NginxUpstreamTuningTool() {
  const [workerProcesses, setWorkerProcesses] = useState('8')
  const [workerConnections, setWorkerConnections] = useState('1024')
  const [clientRps, setClientRps] = useState('800')
  const [avgResponseMs, setAvgResponseMs] = useState('150')
  const [keepalivePool, setKeepalivePool] = useState('0')
  const [upstreamCount, setUpstreamCount] = useState('4')
  const [upstreamCallsPerRequest, setUpstreamCallsPerRequest] = useState('1')
  const [upstreamMs, setUpstreamMs] = useState('80')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: tuneNginx({
          workerProcesses: Number(workerProcesses),
          workerConnections: Number(workerConnections),
          clientRps: Number(clientRps),
          avgResponseMs: Number(avgResponseMs),
          keepalivePool: Number(keepalivePool),
          upstreamCount: Number(upstreamCount),
          upstreamCallsPerRequest: Number(upstreamCallsPerRequest),
          upstreamMs: Number(upstreamMs),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '估算失败' }
    }
  }, [workerProcesses, workerConnections, clientRps, avgResponseMs, keepalivePool, upstreamCount, upstreamCallsPerRequest, upstreamMs])

  const copyConf = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.conf)
    toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="Nginx 连接容量与 upstream 调优" description="并发连接够不够、keepalive 开多大、TIME_WAIT 会不会把端口耗光">
      <Panel title="参数">
        <div className="grid2">
          <Field label="worker_processes">
            <Input value={workerProcesses} onChange={setWorkerProcesses} ariaLabel="worker 进程数" />
          </Field>
          <Field label="worker_connections">
            <Input value={workerConnections} onChange={setWorkerConnections} ariaLabel="worker_connections" />
          </Field>
          <Field label="请求速率（QPS）">
            <Input value={clientRps} onChange={setClientRps} ariaLabel="请求速率" />
          </Field>
          <Field label="平均响应时间（ms）">
            <Input value={avgResponseMs} onChange={setAvgResponseMs} ariaLabel="平均响应时间" />
          </Field>
          <Field label="upstream keepalive 池" hint="0 = 不开长连接">
            <Input value={keepalivePool} onChange={setKeepalivePool} ariaLabel="keepalive 池" />
          </Field>
          <Field label="upstream 后端台数">
            <Input value={upstreamCount} onChange={setUpstreamCount} ariaLabel="后端台数" />
          </Field>
          <Field label="每请求 upstream 调用次数">
            <Input value={upstreamCallsPerRequest} onChange={setUpstreamCallsPerRequest} ariaLabel="upstream 调用次数" />
          </Field>
          <Field label="上游平均耗时（ms）">
            <Input value={upstreamMs} onChange={setUpstreamMs} ariaLabel="上游耗时" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="容量结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: VERDICT_COLOR[result.data.verdict], border: 'none' }}>
                {result.data.verdict}
              </span>
              <span className="chip">并发连接 {result.data.totalConcurrent}</span>
              <span className="chip">上限 {result.data.maxConnections}</span>
              <span className="chip chip-warn">占用 {result.data.utilization}%</span>
              <span className="chip">建议 keepalive {result.data.recommendedKeepalive}</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>客户端连接</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.concurrentClients}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>QPS × 响应时间</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>到后端的在途连接</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.concurrentUpstream}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>QPS × 调用次数 × 上游耗时 ÷ 后端台数</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>TIME_WAIT 产生速率</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.timeWaitPerSecond}/s</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>端口可持续回收上限约 {result.data.maxRpsWithoutKeepalive}/s（2.8 万端口 ÷ 60 秒）</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="nginx.conf" action={<Button variant="ghost" onClick={() => void copyConf()}>复制配置</Button>}>
            <ResultBox value={result.data.conf} rows={18} />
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
        <Panel title="估算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>worker_connections 是「每个 worker 的连接数」上限，总容量 = 进程数 × 该值；Linux 下每个 upstream 连接也占一个名额。</li>
          <li>Nginx 自身到后端的 keepalive 需要 <span className="mono">proxy_http_version 1.1</span> + 清空 <span className="mono">Connection</span> 头才生效，这三行少一行就白配。</li>
          <li>TIME_WAIT 估算按 Linux 默认端口范围 32768–60999 与 60 秒回收，改过 <span className="mono">ip_local_port_range</span> 或 <span className="mono">tcp_tw_reuse</span> 时结论会变。</li>
          <li>不估算 TLS 握手开销、HTTP/2 多路复用带来的连接数下降，也不考虑系统 somaxconn 与 fd 上限（记得查 <span className="mono">ulimit -n</span>）。</li>
          <li>502/504 归因：502 多半是后端拒绝（端口未监听/进程打满），504 是后端超过 proxy_read_timeout 未响应。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
