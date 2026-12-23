import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { estimateIndexSize } from './size'

export default function DbIndexSizeTool() {
  const [rowCount, setRowCount] = useState('5000000')
  const [rowBytes, setRowBytes] = useState('220')
  const [secondaryIndexes, setSecondaryIndexes] = useState('3')
  const [keyBytes, setKeyBytes] = useState('24')
  const [fillFactor, setFillFactor] = useState('0.7')
  const [dailyInserts, setDailyInserts] = useState('20000')
  const [dailyUpdates, setDailyUpdates] = useState('50000')
  const [dailyDeletes, setDailyDeletes] = useState('2000')
  const [pageBytes, setPageBytes] = useState('16384')
  const [bufferPoolGB, setBufferPoolGB] = useState('8')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: estimateIndexSize({
          rowCount: Number(rowCount),
          rowBytes: Number(rowBytes),
          secondaryIndexes: Number(secondaryIndexes),
          keyBytes: Number(keyBytes),
          fillFactor: Number(fillFactor),
          dailyInserts: Number(dailyInserts),
          dailyUpdates: Number(dailyUpdates),
          dailyDeletes: Number(dailyDeletes),
          pageBytes: Number(pageBytes),
          bufferPoolGB: Number(bufferPoolGB),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [rowCount, rowBytes, secondaryIndexes, keyBytes, fillFactor, dailyInserts, dailyUpdates, dailyDeletes, pageBytes, bufferPoolGB])

  return (
    <ToolLayout title="索引体积与写放大" description="加了索引磁盘涨多少、每次插入多写几倍、buffer pool 够不够装">
      <Panel title="表结构">
        <div className="grid2">
          <Field label="表行数">
            <Input value={rowCount} onChange={setRowCount} ariaLabel="表行数" />
          </Field>
          <Field label="每行数据字节" hint="所有列宽度之和的估算值">
            <Input value={rowBytes} onChange={setRowBytes} ariaLabel="每行字节" />
          </Field>
          <Field label="二级索引数量">
            <Input value={secondaryIndexes} onChange={setSecondaryIndexes} ariaLabel="二级索引数" />
          </Field>
          <Field label="索引列平均字节" hint="含主键后缀，单列 INT 约 4~8，varchar(64) utf8mb4 约 256">
            <Input value={keyBytes} onChange={setKeyBytes} ariaLabel="索引列字节" />
          </Field>
          <Field label="页填充率（0.2~1）" hint="自增主键 0.9，随机主键 0.5~0.7">
            <Input value={fillFactor} onChange={setFillFactor} ariaLabel="页填充率" />
          </Field>
          <Field label="页大小（字节）">
            <Input value={pageBytes} onChange={setPageBytes} ariaLabel="页大小" />
          </Field>
        </div>
      </Panel>

      <Panel title="写入量与内存">
        <div className="grid2">
          <Field label="每日插入行数">
            <Input value={dailyInserts} onChange={setDailyInserts} ariaLabel="每日插入" />
          </Field>
          <Field label="每日更新行数">
            <Input value={dailyUpdates} onChange={setDailyUpdates} ariaLabel="每日更新" />
          </Field>
          <Field label="每日删除行数">
            <Input value={dailyDeletes} onChange={setDailyDeletes} ariaLabel="每日删除" />
          </Field>
          <Field label="buffer pool（GB）">
            <Input value={bufferPoolGB} onChange={setBufferPoolGB} ariaLabel="buffer pool" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="测算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#7e22ce', border: 'none' }}>
                表总量 {result.data.totalGB.toFixed(2)} GB
              </span>
              <span className="chip">索引 {result.data.secondaryTotalGB.toFixed(2)} GB</span>
              <span className="chip chip-warn">写放大 {result.data.writeAmplification.toFixed(1)} 倍</span>
              <span className="chip">B+ 树 {result.data.treeHeight} 层</span>
              <span className="chip">buffer 覆盖 {(result.data.bufferCoverage * 100).toFixed(0)}%</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>聚簇索引（表数据）</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.clusteredGB.toFixed(2)} GB</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>单个二级索引</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.perIndexGB.toFixed(2)} GB</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>索引占表体积</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{(result.data.indexShare * 100).toFixed(0)}%</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>每页行数 / 每日增长</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.rowsPerPage} 行 / {result.data.dailyGrowthGB.toFixed(3)} GB</td>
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

          <Panel title="索引体检表（模拟 DBA 视角）">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr className="faint">
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>检查项</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>判断</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>建议</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '6px 8px' }}>索引数量</td>
                  <td style={{ padding: '6px 8px' }}>{Number(secondaryIndexes)} 个</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>{Number(secondaryIndexes) <= 5 ? '合理' : '写密集表建议 ≤ 5'}</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '6px 8px' }}>buffer pool 覆盖率</td>
                  <td style={{ padding: '6px 8px' }}>{(result.data.bufferCoverage * 100).toFixed(0)}%</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>{result.data.bufferCoverage >= 1 ? '整表可缓存' : result.data.bufferCoverage >= 0.3 ? '只能缓存热数据，注意冷查询' : '严重不足'}</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '6px 8px' }}>写放大</td>
                  <td style={{ padding: '6px 8px' }}>{result.data.writeAmplification.toFixed(1)}×</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>{result.data.writeAmplification <= 2.5 ? '可接受' : '考虑删冗余索引 / 合并组合索引'}</td>
                </tr>
              </tbody>
            </table>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>二级索引叶子节点除了索引列，还要存 6 字节主键引用和页内指针，所以窄索引的实际体积常比「列宽 × 行数」更大。</li>
          <li>填充率决定页内空隙。自增主键顺序插入约 0.9；UUID 等随机主键造成页分裂，实测常只有 0.5~0.7，体积直接翻倍。</li>
          <li>写放大按「行数据 + 每个索引各一次」线性估算，不含更新时的旧记录标记删除、undo log、redo log 与 doublewrite。</li>
          <li>B+ 树层数为估算，真实层数取决于键长度与页分裂分布；层数每 +1，查询多一次随机 IO。</li>
          <li>不建模压缩表（ROW_FORMAT=COMPRESSED）、分区表、列式存储；这些会显著改变体积结论。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
