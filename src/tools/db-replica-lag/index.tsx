import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planReplicaLag } from './lag'

export default function DbReplicaLagTool() {
  const [writeTps, setWriteTps] = useState('800')
  const [binlogKbPerTxn, setBinlogKbPerTxn] = useState('4')
  const [replayTpsPerThread, setReplayTpsPerThread] = useState('600')
  const [parallelWorkers, setParallelWorkers] = useState('4')
  const [networkMbps, setNetworkMbps] = useState('200')
  const [burstSeconds, setBurstSeconds] = useState('60')
  const [burstMultiplier, setBurstMultiplier] = useState('4')
  const [allowedLagSeconds, setAllowedLagSeconds] = useState('3')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planReplicaLag({
          writeTps: Number(writeTps),
          binlogKbPerTxn: Number(binlogKbPerTxn),
          replayTpsPerThread: Number(replayTpsPerThread),
          parallelWorkers: Number(parallelWorkers),
          networkMbps: Number(networkMbps),
          burstSeconds: Number(burstSeconds),
          burstMultiplier: Number(burstMultiplier),
          allowedLagSeconds: Number(allowedLagSeconds),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [writeTps, binlogKbPerTxn, replayTpsPerThread, parallelWorkers, networkMbps, burstSeconds, burstMultiplier, allowedLagSeconds])

  return (
    <ToolLayout title="主从复制延迟预算" description="从库追不追得上主库、突发之后要多久才追平">
      <Panel title="主库写入">
        <div className="grid2">
          <Field label="写入 TPS（事务/秒）" hint="按峰值事务数，不是查询数">
            <Input value={writeTps} onChange={setWriteTps} ariaLabel="写入 TPS" />
          </Field>
          <Field label="单事务 binlog（KB）" hint="ROW 格式下约等于变更行宽之和">
            <Input value={binlogKbPerTxn} onChange={setBinlogKbPerTxn} ariaLabel="单事务 binlog" />
          </Field>
          <Field label="突发持续（秒）">
            <Input value={burstSeconds} onChange={setBurstSeconds} ariaLabel="突发时长" />
          </Field>
          <Field label="突发倍数">
            <Input value={burstMultiplier} onChange={setBurstMultiplier} ariaLabel="突发倍数" />
          </Field>
        </div>
      </Panel>

      <Panel title="从库回放">
        <div className="grid2">
          <Field label="单线程回放速度（事务/秒）" hint="可在从库压测取，通常 500~3000">
            <Input value={replayTpsPerThread} onChange={setReplayTpsPerThread} ariaLabel="单线程回放速度" />
          </Field>
          <Field label="parallel_workers" hint="MySQL 8 建议等于 CPU 核数">
            <Input value={parallelWorkers} onChange={setParallelWorkers} ariaLabel="并行 worker 数" />
          </Field>
          <Field label="复制网络带宽（Mbps）">
            <Input value={networkMbps} onChange={setNetworkMbps} ariaLabel="复制带宽" />
          </Field>
          <Field label="允许最大延迟（秒）" hint="超过这个值，读从库就会读到过期数据">
            <Input value={allowedLagSeconds} onChange={setAllowedLagSeconds} ariaLabel="允许延迟" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.fallingBehind ? '#b91c1c' : '#15803d', border: 'none' }}>
                {result.data.fallingBehind ? '稳态持续落后' : '稳态可追平'}
              </span>
              <span className="chip chip-warn">积压 {Math.round(result.data.burstBacklog).toLocaleString()} 事务</span>
              <span className="chip">
                {Number.isFinite(result.data.catchUpSeconds) ? '追平 ' + result.data.catchUpSeconds.toFixed(0) + ' s' : '追不平'}
              </span>
              <span className="chip">{result.data.networkOk ? '带宽够用' : '带宽不足'}</span>
              <span className="chip">突发需 {result.data.requiredWorkers} worker</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>binlog 生成速率</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.binlogMBps.toFixed(2)} MB/s</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>即 {(result.data.binlogMBps * 86400).toFixed(0)} MB/天</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>从库回放能力</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.round(result.data.replayCapacity)} 事务/秒</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>主库写入 {writeTps} 事务/秒</td>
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

          <Panel title="推荐配置">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{[
              '# 主库',
              'binlog_format = ROW',
              'binlog_row_image = MINIMAL   # 只记变更列，binlog 直接小一半',
              'binlog_group_commit_sync_delay = 0',
              'sync_binlog = 1              # 转账类业务才需要，普通业务可 100',
              '',
              '# 从库',
              'replica_parallel_type = LOGICAL_CLOCK',
              'replica_parallel_workers = ' + Math.max(4, result.data.requiredWorkers),
              'replica_preserve_commit_order = ON',
              'replica_net_timeout = 10',
              '',
              '# 监控（延迟超过 ' + allowedLagSeconds + ' 秒告警）',
              'Seconds_Behind_Source > ' + allowedLagSeconds,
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
          <li>核心判据只有一条：回放能力 ≥ 写入速率，否则延迟单调增长。worker 数再多也救不了单笔大事务。</li>
          <li>并行复制以「组提交」为单位并行，同组内事务仍串行；主库单线程写入时，从库并行度等于没有。</li>
          <li>catch-up 按剩余能力线性推算，未建模从库同时还在处理自身查询导致的 CPU 争抢（真实会更慢）。</li>
          <li>Seconds_Behind_Source 在网络中断后会失真，长事务期间也不动，建议额外用 heartbeat 表或 GTID 位点监控。</li>
          <li>不建模半同步复制（after_sync）带来的主库提交延迟，那部分直接加到写入 RT 上。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
