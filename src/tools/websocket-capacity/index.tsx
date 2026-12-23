import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planWebsocket } from './ws'

const VERDICT_COLOR: Record<string, string> = { 内存充裕: '#15803d', 内存吃紧: '#b45309', 内存不足: '#dc2626' }

export default function WebsocketCapacityTool() {
  const [connections, setConnections] = useState('100000')
  const [bufferKb, setBufferKb] = useState('8')
  const [messagesPerSecond, setMessagesPerSecond] = useState('0.2')
  const [messageBytes, setMessageBytes] = useState('512')
  const [heartbeatSeconds, setHeartbeatSeconds] = useState('30')
  const [heartbeatBytes, setHeartbeatBytes] = useState('4')
  const [fdLimit, setFdLimit] = useState('65535')
  const [memoryGb, setMemoryGb] = useState('16')
  const [appObjectKb, setAppObjectKb] = useState('12')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planWebsocket({
          connections: Number(connections),
          bufferKb: Number(bufferKb),
          messagesPerSecond: Number(messagesPerSecond),
          messageBytes: Number(messageBytes),
          heartbeatSeconds: Number(heartbeatSeconds),
          heartbeatBytes: Number(heartbeatBytes),
          fdLimit: Number(fdLimit),
          memoryGb: Number(memoryGb),
          appObjectKb: Number(appObjectKb),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '估算失败' }
    }
  }, [connections, bufferKb, messagesPerSecond, messageBytes, heartbeatSeconds, heartbeatBytes, fdLimit, memoryGb, appObjectKb])

  return (
    <ToolLayout title="WebSocket 长连接容量" description="十万连接到底要多少内存、多少 fd、多少带宽，一台机器扛不扛得住">
      <Panel title="参数">
        <div className="grid2">
          <Field label="目标连接数">
            <Input value={connections} onChange={setConnections} ariaLabel="连接数" />
          </Field>
          <Field label="单连接缓冲（KB）" hint="收发各一份，内核+应用">
            <Input value={bufferKb} onChange={setBufferKb} ariaLabel="连接缓冲" />
          </Field>
          <Field label="每连接每秒消息数">
            <Input value={messagesPerSecond} onChange={setMessagesPerSecond} ariaLabel="消息频率" />
          </Field>
          <Field label="平均消息字节">
            <Input value={messageBytes} onChange={setMessageBytes} ariaLabel="消息大小" />
          </Field>
          <Field label="心跳间隔（秒）">
            <Input value={heartbeatSeconds} onChange={setHeartbeatSeconds} ariaLabel="心跳间隔" />
          </Field>
          <Field label="心跳包字节">
            <Input value={heartbeatBytes} onChange={setHeartbeatBytes} ariaLabel="心跳包字节" />
          </Field>
          <Field label="单进程 fd 上限">
            <Input value={fdLimit} onChange={setFdLimit} ariaLabel="fd 上限" />
          </Field>
          <Field label="单机内存（GB）">
            <Input value={memoryGb} onChange={setMemoryGb} ariaLabel="内存" />
          </Field>
          <Field label="每连接应用对象开销（KB）">
            <Input value={appObjectKb} onChange={setAppObjectKb} ariaLabel="应用对象开销" />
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
              <span className="chip">内存合计 {result.data.totalMemoryGb} GB</span>
              <span className="chip">单连接 {result.data.memoryPerConnectionKb} KB</span>
              <span className="chip chip-warn">需要 fd {result.data.fdNeeded.toLocaleString()}</span>
              <span className="chip">消息 {result.data.msgPerSecond.toLocaleString()} 条/秒</span>
              <span className="chip">总带宽 {result.data.totalBandwidthMbps} Mbps</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>业务消息带宽</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.broadcastBandwidthMbps} Mbps</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>消息数 × 大小</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>心跳带宽</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.heartbeatBandwidthMbps} Mbps</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>双向小包，量不大但很占中断</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>线程/进程需求</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.processesNeeded} 个</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>每进程最多 {result.data.connectionsPerProcess.toLocaleString()} 条（受 fd 限制）</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>内存上限可承载</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.memoryLimitConnections.toLocaleString()} 条</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>按内存 70% 可用估算</td>
                </tr>
              </tbody>
            </table>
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
          <li>单连接内存 = 内核收发缓冲 ×2 + 应用缓冲 ×2 + 框架会话对象；Swoole 的 <span className="mono">buffer_output_size</span> 与实际对象大小差别很大，务必以压测为准。</li>
          <li>每条 TCP 连接占 1 个文件句柄，还要给监听端口、日志、管道留余量；<span className="mono">ulimit -n</span> 与 <span className="mono">fs.file-max</span> 都要调。</li>
          <li>带宽按「每连接各发各的」计算；如果是广播（一条消息发给 N 人），实际出口带宽要乘以房间人数。</li>
          <li>不估算 TLS 握手/加解密 CPU、心跳定时器的堆内存、以及 NAT/负载均衡的超时断连（Nginx 默认 60s 空闲断开）。</li>
          <li>单机连接数还受四元组与端口限制：作为服务端主要看 fd 与内存，客户端（反向连接）才受端口数限制。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
