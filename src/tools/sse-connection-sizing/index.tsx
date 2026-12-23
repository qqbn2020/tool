import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planSseCapacity } from './sse'

export default function SseConnectionSizingTool() {
  const [peakConnections, setPeakConnections] = useState('20000')
  const [memoryKbPerConn, setMemoryKbPerConn] = useState('24')
  const [heartbeatSeconds, setHeartbeatSeconds] = useState('25')
  const [heartbeatBytes, setHeartbeatBytes] = useState('24')
  const [messageBytes, setMessageBytes] = useState('512')
  const [messagesPerSec, setMessagesPerSec] = useState('0.05')
  const [memoryPerNodeGB, setMemoryPerNodeGB] = useState('4')
  const [maxConnPerNode, setMaxConnPerNode] = useState('10000')
  const [gatewayTimeoutSeconds, setGatewayTimeoutSeconds] = useState('60')
  const [bandwidthMbps, setBandwidthMbps] = useState('100')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planSseCapacity({
          peakConnections: Number(peakConnections),
          memoryKbPerConn: Number(memoryKbPerConn),
          heartbeatSeconds: Number(heartbeatSeconds),
          heartbeatBytes: Number(heartbeatBytes),
          messageBytes: Number(messageBytes),
          messagesPerSec: Number(messagesPerSec),
          memoryPerNodeGB: Number(memoryPerNodeGB),
          maxConnPerNode: Number(maxConnPerNode),
          gatewayTimeoutSeconds: Number(gatewayTimeoutSeconds),
          bandwidthMbps: Number(bandwidthMbps),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [peakConnections, memoryKbPerConn, heartbeatSeconds, heartbeatBytes, messageBytes, messagesPerSec, memoryPerNodeGB, maxConnPerNode, gatewayTimeoutSeconds, bandwidthMbps])

  return (
    <ToolLayout title="SSE 长连接容量测算" description="几万条推送连接要多少内存、进程和带宽，心跳该设多少"
      >
      <Panel title="连接规模">
        <div className="grid2">
          <Field label="峰值在线连接数">
            <Input value={peakConnections} onChange={setPeakConnections} ariaLabel="峰值连接数" />
          </Field>
          <Field label="单连接驻留内存（KB）" hint="Node/Go 约 10~40；PHP-FPM 每连接占一个进程，按进程 RSS 算">
            <Input value={memoryKbPerConn} onChange={setMemoryKbPerConn} ariaLabel="单连接内存" />
          </Field>
          <Field label="单机可用于连接的内存（GB）">
            <Input value={memoryPerNodeGB} onChange={setMemoryPerNodeGB} ariaLabel="单机内存" />
          </Field>
          <Field label="单机连接上限（fd）">
            <Input value={maxConnPerNode} onChange={setMaxConnPerNode} ariaLabel="单机连接上限" />
          </Field>
        </div>
      </Panel>

      <Panel title="心跳与消息">
        <div className="grid2">
          <Field label="心跳间隔（秒）" hint="常用 15~30，必须远小于网关空闲超时">
            <Input value={heartbeatSeconds} onChange={setHeartbeatSeconds} ariaLabel="心跳间隔" />
          </Field>
          <Field label="每条心跳字节">
            <Input value={heartbeatBytes} onChange={setHeartbeatBytes} ariaLabel="心跳字节" />
          </Field>
          <Field label="每条业务消息字节">
            <Input value={messageBytes} onChange={setMessageBytes} ariaLabel="消息字节" />
          </Field>
          <Field label="每连接每秒消息数">
            <Input value={messagesPerSec} onChange={setMessagesPerSec} ariaLabel="消息速率" />
          </Field>
          <Field label="网关空闲超时（秒）">
            <Input value={gatewayTimeoutSeconds} onChange={setGatewayTimeoutSeconds} ariaLabel="网关超时" />
          </Field>
          <Field label="出口带宽（Mbps）">
            <Input value={bandwidthMbps} onChange={setBandwidthMbps} ariaLabel="出口带宽" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="容量结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#0891b2', border: 'none' }}>
                单机 {Math.round(result.data.perNodeConns).toLocaleString()} 连接
              </span>
              <span className="chip chip-warn">需 {result.data.nodes} 台</span>
              <span className="chip">总内存 {result.data.totalMemoryGB.toFixed(2)} GB</span>
              <span className="chip">带宽 {result.data.totalMbps.toFixed(2)} Mbps</span>
              <span className="chip">{result.data.heartbeatSafe ? '心跳配置安全' : '心跳会被掐断'}</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>内存可支撑连接数</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.memoryCapConns.toLocaleString()}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>单机内存 × 70% ÷ 单连接</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>心跳带宽</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.heartbeatMbps.toFixed(2)} Mbps</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>业务消息带宽</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.messageMbps.toFixed(2)} Mbps</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>带宽占用率</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(result.data.bandwidthShare * 100).toFixed(1)}%</td>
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

          <Panel title="网关与运行环境">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{[
              '# nginx 反代 SSE 必须关缓冲，否则消息被攒着不发',
              'proxy_buffering off;',
              'proxy_cache off;',
              'proxy_http_version 1.1;',
              'proxy_set_header Connection "";',
              'proxy_read_timeout ' + Math.max(Number(gatewayTimeoutSeconds), Number(heartbeatSeconds) * 3) + 's;',
              'chunked_transfer_encoding off;',
              '',
              '# 系统',
              'ulimit -n ' + Math.max(65535, Number(maxConnPerNode) * 2),
              'net.ipv4.tcp_max_syn_backlog = 65535',
              'net.core.somaxconn = 65535',
              '',
              '# 响应头（浏览器端 EventSource 用）',
              'Content-Type: text/event-stream',
              'Cache-Control: no-cache',
              'X-Accel-Buffering: no',
            ].join('\n')}</pre>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>SSE 走 HTTP 长连接，浏览器同域并发连接有限制（HTTP/1.1 约 6 个），要用 HTTP/2 或独立子域。</li>
          <li>PHP-FPM 场景下每个 SSE 连接占一个 worker 进程，几十个连接就能吃光进程池；长连接请用 Swoole/Node/Go 之类的异步运行时。</li>
          <li>nginx 默认 proxy_buffering on 会把 SSE 消息攒在缓冲区，必须显式关闭，否则前端看起来"没消息"。</li>
          <li>心跳间隔必须小于网关与浏览器的空闲超时的一半，否则会被静默断开。</li>
          <li>心跳流量按「连接数 × 心跳字节 ÷ 间隔」估算，不含 TCP/TLS 头开销与代理转发成本，实际按算出的 1.3 倍预留。</li>
      </ul>
      </Panel>
    </ToolLayout>
  )
}
