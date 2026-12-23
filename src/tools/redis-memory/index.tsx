import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { estimateRedis } from './redis'

export default function RedisMemoryTool() {
  const [keys, setKeys] = useState('5000000')
  const [keyBytes, setKeyBytes] = useState('28')
  const [valueBytes, setValueBytes] = useState('120')
  const [hashFields, setHashFields] = useState('0')
  const [ttlDays, setTtlDays] = useState('7')
  const [writePerSecond, setWritePerSecond] = useState('2000')
  const [availableGb, setAvailableGb] = useState('16')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: estimateRedis({
          keys: Number(keys),
          keyBytes: Number(keyBytes),
          valueBytes: Number(valueBytes),
          hashFields: Number(hashFields),
          ttlDays: Number(ttlDays),
          writePerSecond: Number(writePerSecond),
          availableGb: Number(availableGb),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [keys, keyBytes, valueBytes, hashFields, ttlDays, writePerSecond, availableGb])

  return (
    <ToolLayout title="Redis 内存与规模估算" description="按 key 规模与长度算出要吃多少内存，判断单机够不够、maxmemory 该设多少">
      <Panel title="规模参数">
        <div className="grid2">
          <Field label="key 数量">
            <Input value={keys} onChange={setKeys} ariaLabel="key 数量" />
          </Field>
          <Field label="key 平均长度（字节）">
            <Input value={keyBytes} onChange={setKeyBytes} ariaLabel="key 长度" />
          </Field>
          <Field label="value 平均长度（字节）">
            <Input value={valueBytes} onChange={setValueBytes} ariaLabel="value 长度" />
          </Field>
          <Field label="数据类型">
            <Select
              value={hashFields === '0' ? 'string' : 'hash'}
              onChange={(value) => setHashFields(value === 'string' ? '0' : '8')}
              options={[
                { value: 'string', label: 'string（一个 key 一个值）' },
                { value: 'hash', label: 'hash（一个 key 多个字段）' },
              ]}
            />
          </Field>
          {hashFields !== '0' && (
            <Field label="hash 平均字段数">
              <Input value={hashFields} onChange={setHashFields} ariaLabel="hash 字段数" />
            </Field>
          )}
          <Field label="过期时间（天）" hint="0 表示不过期">
            <Input value={ttlDays} onChange={setTtlDays} ariaLabel="过期天数" />
          </Field>
          <Field label="写入速率（key/秒）">
            <Input value={writePerSecond} onChange={setWritePerSecond} ariaLabel="写入速率" />
          </Field>
          <Field label="可用内存（GB）">
            <Input value={availableGb} onChange={setAvailableGb} ariaLabel="可用内存" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="估算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.fits ? '#15803d' : '#dc2626', border: 'none' }}>
                约 {result.data.totalMb} MB
              </span>
              <span className="chip">每 key {result.data.perKeyBytes} 字节</span>
              <span className="chip chip-ok">建议 maxmemory {result.data.maxmemoryMb} MB</span>
              <span className="chip">可用安全线 {result.data.usableGb} GB</span>
            </div>
            <div style={{ overflowX: 'auto', marginTop: 12 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>构成</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>占用（MB）</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.breakdown.map((item) => (
                    <tr key={item.label} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>{item.label}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{item.mb}</td>
                      <td className="faint" style={{ padding: '6px 8px' }}>{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="建议">
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
              {result.data.suggestions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>每个 key 的固定开销按 <span className="mono">dictEntry(24B) + robj(16B) + 过期字典(32B) + sds 头部</span> 估算，key 名越长这部分占比越高。</li>
          <li>hash 在字段 ≤128 且值 ≤64 字节时用 listpack 存储，非常省；超过阈值会转 hashtable，内存陡增——工具会自动切换估算方式。</li>
          <li>碎片按总量的 15% 计，真实环境常见 1.05–1.5（<span className="mono">INFO memory</span> 的 <span className="mono">mem_fragmentation_ratio</span>）。</li>
          <li>maxmemory 建议留 25% 余量，用于 fork 时的 COW、客户端输出缓冲与复制积压。</li>
          <li>不做真实埋点：想知道准确值，用 <span className="mono">MEMORY USAGE key</span> 抽样几个真实 key 再乘以数量。</li>
          <li>不覆盖 Stream、ZSet skiplist、List quicklist 等结构的特殊开销，也不考虑集群分片与副本内存。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
