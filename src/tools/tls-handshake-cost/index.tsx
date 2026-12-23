import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { compareResumption, computeTlsCost, type Resumption, type TlsVersion } from './tls'

export default function TlsHandshakeCostTool() {
  const [newConnectionsPerSec, setNewConnectionsPerSec] = useState('300')
  const [rttMs, setRttMs] = useState('30')
  const [version, setVersion] = useState<TlsVersion>('1.3')
  const [resumption, setResumption] = useState<Resumption>('ticket')
  const [ocspStapling, setOcspStapling] = useState('1')
  const [multiplexing, setMultiplexing] = useState('1')
  const [cpuMsPerHandshake, setCpuMsPerHandshake] = useState('0.4')
  const [cores, setCores] = useState('8')

  const params = useMemo(
    () => ({
      newConnectionsPerSec: Number(newConnectionsPerSec),
      rttMs: Number(rttMs),
      version,
      resumption,
      ocspStapling: ocspStapling === '1',
      multiplexing: multiplexing === '1',
      cpuMsPerHandshake: Number(cpuMsPerHandshake),
      cores: Number(cores),
    }),
    [newConnectionsPerSec, rttMs, version, resumption, ocspStapling, multiplexing, cpuMsPerHandshake, cores],
  )

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: computeTlsCost(params), compare: compareResumption(params) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [params])

  return (
    <ToolLayout title="TLS 握手成本测算" description="握手吃几个 RTT、耗多少 CPU，开不开复用差多少延迟">
      <Panel title="链路参数">
        <div className="grid2">
          <Field label="每秒新建连接数" hint="长连接下的复用率越高，这个数越小">
            <Input value={newConnectionsPerSec} onChange={setNewConnectionsPerSec} ariaLabel="每秒新建连接" />
          </Field>
          <Field label="网络 RTT（ms）" hint="同城 5~20，跨省 30~60，跨洲 150+">
            <Input value={rttMs} onChange={setRttMs} ariaLabel="RTT" />
          </Field>
          <Field label="TLS 版本">
            <Select
              value={version}
              onChange={(value) => setVersion(value as TlsVersion)}
              ariaLabel="TLS 版本"
              options={[
                { value: '1.3', label: 'TLS 1.3（1-RTT）' },
                { value: '1.2', label: 'TLS 1.2（2-RTT）' },
              ]}
            />
          </Field>
          <Field label="会话复用">
            <Select
              value={resumption}
              onChange={(value) => setResumption(value as Resumption)}
              ariaLabel="会话复用"
              options={[
                { value: 'none', label: '不复用' },
                { value: 'session', label: 'Session ID' },
                { value: 'ticket', label: 'Session Ticket' },
                { value: 'zero-rtt', label: '0-RTT（仅 1.3）' },
              ]}
            />
          </Field>
          <Field label="OCSP Stapling">
            <Select
              value={ocspStapling}
              onChange={setOcspStapling}
              ariaLabel="OCSP Stapling"
              options={[
                { value: '1', label: '已开启' },
                { value: '0', label: '未开启' },
              ]}
            />
          </Field>
          <Field label="HTTP/2 或 HTTP/3 多路复用">
            <Select
              value={multiplexing}
              onChange={setMultiplexing}
              ariaLabel="多路复用"
              options={[
                { value: '1', label: '已启用' },
                { value: '0', label: '未启用' },
              ]}
            />
          </Field>
          <Field label="单次握手 CPU（ms）" hint="ECDSA P-256 约 0.2~0.5；RSA2048 约 1.5~3">
            <Input value={cpuMsPerHandshake} onChange={setCpuMsPerHandshake} ariaLabel="单次握手CPU" />
          </Field>
          <Field label="服务器核数">
            <Input value={cores} onChange={setCores} ariaLabel="服务器核数" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="测算结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#0e7490', border: 'none' }}>
                首字节前 {result.data.handshakeLatencyMs.toFixed(0)} ms
              </span>
              <span className="chip">{result.data.totalRtts} 个 RTT（TLS {result.data.tlsRtts} + TCP 1）</span>
              <span className="chip chip-warn">CPU {result.data.coresUsed.toFixed(2)} 核 / {(result.data.cpuShare * 100).toFixed(1)}%</span>
              {result.data.savedRtts > 0 && <span className="chip chip-ok">复用省下 {result.data.extraLatencyWithoutResumption} ms</span>}
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="四种策略对比">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>策略</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>TLS RTT</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>首字节前耗时</th>
                  <th style={{ textAlign: 'right', padding: '6px 8px' }}>相对最优</th>
                </tr>
              </thead>
              <tbody>
                {result.compare.map((row) => {
                  const best = Math.min(...result.compare.map((item) => item.latencyMs))
                  return (
                    <tr key={row.label} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>
                        {row.label}
                        {!row.supported && <span className="faint" style={{ fontSize: 12 }}>（当前版本不支持）</span>}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.rtts}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.latencyMs.toFixed(0)} ms</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.latencyMs === best ? '最优' : '+' + (row.latencyMs - best).toFixed(0) + ' ms'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>

          <Panel title="优化建议">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>证书用 ECDSA P-256 代替 RSA2048，握手 CPU 可降一个数量级，同时体积更小。</li>
              <li>开 Session Ticket：<span className="mono">ssl_session_cache shared:SSL:10m; ssl_session_timeout 1d;</span></li>
              <li>开 OCSP Stapling：<span className="mono">ssl_stapling on; ssl_stapling_verify on; resolver ...;</span></li>
              <li>开 HTTP/2 让多资源复用一条连接，新建连接数可降 90% 以上，握手成本随之摊薄。</li>
              <li>边缘层做 TLS 卸载，回源走内网明文或 mTLS，让握手 CPU 落在 CDN 而不是业务机。</li>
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
          <li>RTT 数按协议标准算：TLS 1.3 完整握手 1-RTT、恢复 0~1-RTT；TLS 1.2 完整握手 2-RTT、恢复 1-RTT；TCP 建连固定 1-RTT。</li>
          <li>0-RTT 走 early data，有重放风险，只应对幂等请求开启；且需服务端与客户端都支持 TLS 1.3。</li>
          <li>CPU 只算握手，不含对称加解密（AES-NI 后每请求开销很低，通常不是瓶颈）。</li>
          <li>不含证书链验证、DNS 解析、CDN 回源握手；真实首屏还要叠加这些时间。</li>
          <li>TLS 1.3 的 HelloRetryRequest、客户端证书双向认证会额外增加 RTT，不在此模型内。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
