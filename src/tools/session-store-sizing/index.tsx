import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { formatBytes, planSessionStore } from './session'

export default function SessionStoreSizingTool() {
  const [peakOnlineUsers, setPeakOnlineUsers] = useState('20000')
  const [sessionRatio, setSessionRatio] = useState('0.6')
  const [bytesPerSession, setBytesPerSession] = useState('2048')
  const [ttlMinutes, setTtlMinutes] = useState('120')
  const [keepAliveRatio, setKeepAliveRatio] = useState('0.3')
  const [overheadFactor, setOverheadFactor] = useState('1.6')
  const [instanceMemoryGB, setInstanceMemoryGB] = useState('8')
  const [dataShare, setDataShare] = useState('0.7')
  const [aof, setAof] = useState('0')
  const [replicas, setReplicas] = useState('1')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planSessionStore({
          peakOnlineUsers: Number(peakOnlineUsers),
          sessionRatio: Number(sessionRatio),
          bytesPerSession: Number(bytesPerSession),
          ttlMinutes: Number(ttlMinutes),
          keepAliveRatio: Number(keepAliveRatio),
          overheadFactor: Number(overheadFactor),
          instanceMemoryGB: Number(instanceMemoryGB),
          dataShare: Number(dataShare),
          aof: aof === '1',
          replicas: Number(replicas),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [peakOnlineUsers, sessionRatio, bytesPerSession, ttlMinutes, keepAliveRatio, overheadFactor, instanceMemoryGB, dataShare, aof, replicas])

  return (
    <ToolLayout title="会话存储容量测算" description="在线会话堆到 Redis 里到底要多少内存，设多少 maxmemory、分几片">
      <Panel title="业务参数">
        <div className="grid2">
          <Field label="峰值同时在线用户" hint="按峰值算，不要用日均">
            <Input value={peakOnlineUsers} onChange={setPeakOnlineUsers} ariaLabel="峰值在线用户" />
          </Field>
          <Field label="持有有效会话的比例" hint="0~1，未登录访客不算">
            <Input value={sessionRatio} onChange={setSessionRatio} ariaLabel="会话比例" />
          </Field>
          <Field label="单会话体积（字节）" hint="序列化后大小，PHP session 一般 1~4 KB">
            <Input value={bytesPerSession} onChange={setBytesPerSession} ariaLabel="单会话字节" />
          </Field>
          <Field label="会话 TTL（分钟）">
            <Input value={ttlMinutes} onChange={setTtlMinutes} ariaLabel="TTL 分钟" />
          </Field>
          <Field label="平均占活比例" hint="活跃时段内真正在操作的会话占比，决定键实际留存数">
            <Input value={keepAliveRatio} onChange={setKeepAliveRatio} ariaLabel="占活比例" />
          </Field>
          <Field label="单键开销系数" hint="dictEntry + jemalloc + 过期字典，1.5~2.0">
            <Input value={overheadFactor} onChange={setOverheadFactor} ariaLabel="开销系数" />
          </Field>
        </div>
      </Panel>

      <Panel title="实例参数">
        <div className="grid2">
          <Field label="单实例内存（GB）">
            <Input value={instanceMemoryGB} onChange={setInstanceMemoryGB} ariaLabel="单实例内存" />
          </Field>
          <Field label="数据可用占比" hint="其余留给 fork COW、内存碎片、其他业务键">
            <Input value={dataShare} onChange={setDataShare} ariaLabel="数据占比" />
          </Field>
          <Field label="持久化">
            <Select
              value={aof}
              onChange={setAof}
              ariaLabel="持久化方式"
              options={[
                { value: '0', label: '仅 RDB（会话推荐）' },
                { value: '1', label: '开启 AOF' },
              ]}
            />
          </Field>
          <Field label="从库 / 副本数">
            <Input value={replicas} onChange={setReplicas} ariaLabel="副本数" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="测算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#0f766e', border: 'none' }}>
                {result.data.keys.toLocaleString()} 个会话键
              </span>
              <span className="chip chip-warn">数据 {formatBytes(result.data.dataBytes)}</span>
              <span className="chip">分片 {result.data.shards} 个</span>
              <span className="chip">单片 maxmemory {formatBytes(result.data.maxmemoryGB * 1024 ** 3)}</span>
              <span className="chip">总内存 {formatBytes(result.data.totalBytes)}</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>序列化原始体积</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{formatBytes(result.data.rawBytes)}</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>计入单键开销后的数据</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{formatBytes(result.data.dataBytes)}</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>fork 期间额外内存（COW）</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{formatBytes(result.data.forkBytes)}</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>建议淘汰策略</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.policy}</td>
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

          <Panel title="可直接用的配置片段">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{[
              '# redis.conf（单实例）',
              'maxmemory ' + Math.round(result.data.maxmemoryGB * 1024) + 'mb',
              'maxmemory-policy ' + (result.data.policy.startsWith('volatile') ? 'volatile-lru' : 'noeviction'),
              'maxmemory-samples 10',
              '# 会话键命名建议：sess:{id}，统一带 TTL，禁止无 TTL 写入',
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
          <li>键数 = 在线用户 × 会话比例 ÷ 占活比例。未活跃但未过期的会话仍占内存，所以不能只按在线数算。</li>
          <li>单键开销系数覆盖 dictEntry、SDS 头、jemalloc size class 与过期字典；实测小键（几十字节）真实占用常是载荷的 2~3 倍。</li>
          <li>fork 内存按 COW 保守估算：RDB 取数据量 30%，AOF rewrite 取 50%。写入越密集，实际 COW 越接近上限。</li>
          <li>总内存含副本，因为每个副本都要存一份完整数据，主从全量同步还需要额外带宽与磁盘。</li>
          <li>不建模 Redis Cluster 的槽位分布不均、大 key、Pipeline 峰值缓冲；单键超过 64 KB 就该拆。</li>
          <li>会话只是 Redis 的一部分用途，若同实例还跑缓存、队列、排行榜，请把这部分内存另算后从数据占比里扣掉。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
