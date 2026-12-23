import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planConnMemory } from './conn'

export default function MysqlConnectionMemoryTool() {
  const [maxConnections, setMaxConnections] = useState('500')
  const [threadStackKb, setThreadStackKb] = useState('256')
  const [sortBufferKb, setSortBufferKb] = useState('256')
  const [joinBufferKb, setJoinBufferKb] = useState('256')
  const [readBufferKb, setReadBufferKb] = useState('128')
  const [readRndKb, setReadRndKb] = useState('256')
  const [binlogCacheKb, setBinlogCacheKb] = useState('32')
  const [netBufferKb, setNetBufferKb] = useState('16')
  const [bufferUsageRatio, setBufferUsageRatio] = useState('0.5')
  const [bufferPoolGB, setBufferPoolGB] = useState('8')
  const [globalOtherGB, setGlobalOtherGB] = useState('1')
  const [physicalGB, setPhysicalGB] = useState('16')
  const [appInstances, setAppInstances] = useState('4')
  const [poolPerInstance, setPoolPerInstance] = useState('50')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planConnMemory({
          maxConnections: Number(maxConnections),
          threadStackKb: Number(threadStackKb),
          sortBufferKb: Number(sortBufferKb),
          joinBufferKb: Number(joinBufferKb),
          readBufferKb: Number(readBufferKb),
          readRndKb: Number(readRndKb),
          binlogCacheKb: Number(binlogCacheKb),
          netBufferKb: Number(netBufferKb),
          bufferUsageRatio: Number(bufferUsageRatio),
          bufferPoolGB: Number(bufferPoolGB),
          globalOtherGB: Number(globalOtherGB),
          physicalGB: Number(physicalGB),
          appInstances: Number(appInstances),
          poolPerInstance: Number(poolPerInstance),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [maxConnections, threadStackKb, sortBufferKb, joinBufferKb, readBufferKb, readRndKb, binlogCacheKb, netBufferKb, bufferUsageRatio, bufferPoolGB, globalOtherGB, physicalGB, appInstances, poolPerInstance])

  return (
    <ToolLayout title="MySQL 连接内存预算" description="开 1000 个连接到底吃多少内存，max_connections 该设多少">
      <Panel title="连接数与每连接 buffer">
        <div className="grid2">
          <Field label="max_connections">
            <Input value={maxConnections} onChange={setMaxConnections} ariaLabel="max_connections" />
          </Field>
          <Field label="线程栈等固定开销（KB）">
            <Input value={threadStackKb} onChange={setThreadStackKb} ariaLabel="线程栈开销" />
          </Field>
          <Field label="sort_buffer_size（KB）">
            <Input value={sortBufferKb} onChange={setSortBufferKb} ariaLabel="sort_buffer_size" />
          </Field>
          <Field label="join_buffer_size（KB）">
            <Input value={joinBufferKb} onChange={setJoinBufferKb} ariaLabel="join_buffer_size" />
          </Field>
          <Field label="read_buffer_size（KB）">
            <Input value={readBufferKb} onChange={setReadBufferKb} ariaLabel="read_buffer_size" />
          </Field>
          <Field label="read_rnd_buffer_size（KB）">
            <Input value={readRndKb} onChange={setReadRndKb} ariaLabel="read_rnd_buffer_size" />
          </Field>
          <Field label="binlog_cache_size（KB）">
            <Input value={binlogCacheKb} onChange={setBinlogCacheKb} ariaLabel="binlog_cache_size" />
          </Field>
          <Field label="net_buffer_length（KB）">
            <Input value={netBufferKb} onChange={setNetBufferKb} ariaLabel="net_buffer_length" />
          </Field>
          <Field label="buffer 实际占用比例（0~1）" hint="多数连接只用到小 buffer，正常 0.4~0.6，压测取 1">
            <Input value={bufferUsageRatio} onChange={setBufferUsageRatio} ariaLabel="buffer 占用比例" />
          </Field>
        </div>
      </Panel>

      <Panel title="实例与应用侧">
        <div className="grid2">
          <Field label="innodb_buffer_pool_size（GB）">
            <Input value={bufferPoolGB} onChange={setBufferPoolGB} ariaLabel="buffer pool" />
          </Field>
          <Field label="其他全局内存（GB）" hint="key_buffer、临时表、performance_schema">
            <Input value={globalOtherGB} onChange={setGlobalOtherGB} ariaLabel="其他全局内存" />
          </Field>
          <Field label="实例物理内存（GB）">
            <Input value={physicalGB} onChange={setPhysicalGB} ariaLabel="物理内存" />
          </Field>
          <Field label="应用实例数">
            <Input value={appInstances} onChange={setAppInstances} ariaLabel="应用实例数" />
          </Field>
          <Field label="每实例连接池大小">
            <Input value={poolPerInstance} onChange={setPoolPerInstance} ariaLabel="连接池大小" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="预算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.safe ? '#0369a1' : '#b91c1c', border: 'none' }}>
                峰值 {result.data.totalGB.toFixed(1)} GB / {(result.data.share * 100).toFixed(0)}%
              </span>
              <span className="chip">单连接 {(result.data.perConnKb / 1024).toFixed(1)} MB</span>
              <span className="chip chip-warn">建议 max_connections {result.data.recommendedMaxConnections}</span>
              <span className="chip">应用需 {result.data.appDemand}</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>单连接理论上限</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(result.data.perConnMaxKb / 1024).toFixed(2)} MB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>所有 per-session buffer 同时吃满</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>连接总内存</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.connsGB.toFixed(2)} GB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>max_connections × 单连接</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>buffer pool + 其他</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(result.data.totalGB - result.data.connsGB).toFixed(2)} GB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>全局共享部分</td>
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

          <Panel title="安全配置">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{[
              '[mysqld]',
              'max_connections = ' + Math.min(result.data.recommendedMaxConnections, Math.max(result.data.appDemand, 50)),
              'thread_cache_size = ' + Math.min(64, Math.max(8, Math.ceil(Number(maxConnections) * 0.1))),
              '',
              '# per-session buffer（按需分配，但要按最坏情况算内存）',
              'sort_buffer_size = ' + sortBufferKb + 'K',
              'join_buffer_size = ' + joinBufferKb + 'K',
              'read_buffer_size = ' + readBufferKb + 'K',
              'read_rnd_buffer_size = ' + readRndKb + 'K',
              '',
              '# 连接超时，防止僵死连接占满配额',
              'wait_timeout = 600',
              'interactive_timeout = 600',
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
          <li>关键认知：per-session buffer（sort/join/read）是按需分配的，单个连接很少同时吃满，但极端并发下会同时吃满，所以必须按上限做容量规划。</li>
          <li>单连接内存 = 线程栈 + (各类 buffer 之和 × 实际占用比例)。占用比例 0.5 是常见的稳态值，压测取 1。</li>
          <li>建议连接数按「物理内存 90% − buffer pool − 其他全局」倒推，同时不能低于应用侧实例数 × 连接池，否则高并发下会 Too many connections。</li>
          <li>不建模临时表（tmp_table_size / max_heap_table_size）在磁盘上落地的部分，大排序会把内存压力转成磁盘压力。</li>
          <li>连接数暴涨的正确解法通常是加连接池中间件或缩短事务，而不是调大 max_connections。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
