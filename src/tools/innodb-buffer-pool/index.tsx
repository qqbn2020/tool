import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { estimateBufferPool } from './pool'

const VERDICT_COLOR: Record<string, string> = { 池子充足: '#15803d', 勉强够用: '#b45309', 明显不足: '#dc2626' }

export default function InnodbBufferPoolTool() {
  const [dataGb, setDataGb] = useState('120')
  const [poolGb, setPoolGb] = useState('16')
  const [serverMemGb, setServerMemGb] = useState('32')
  const [readsPerSecond, setReadsPerSecond] = useState('80000')
  const [writesPerSecond, setWritesPerSecond] = useState('300')
  const [ioLatencyMs, setIoLatencyMs] = useState('0.4')
  const [diskMaxIops, setDiskMaxIops] = useState('5000')
  const toast = useToast()

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: estimateBufferPool({
          dataGb: Number(dataGb),
          poolGb: Number(poolGb),
          serverMemGb: Number(serverMemGb),
          readsPerSecond: Number(readsPerSecond),
          writesPerSecond: Number(writesPerSecond),
          ioLatencyMs: Number(ioLatencyMs),
          diskMaxIops: Number(diskMaxIops),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '估算失败' }
    }
  }, [dataGb, poolGb, serverMemGb, readsPerSecond, writesPerSecond, ioLatencyMs, diskMaxIops])

  const copyIni = async () => {
    if (!result.ok) return
    const ok = await copyText(result.data.ini)
    toast(ok ? '已复制配置' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="InnoDB Buffer Pool 估算" description="池子能盖住多少数据、会漏多少读打到磁盘，一眼看出该不该加内存">
      <Panel title="参数">
        <div className="grid2">
          <Field label="业务数据量（GB）" hint="含索引">
            <Input value={dataGb} onChange={setDataGb} ariaLabel="数据量" />
          </Field>
          <Field label="当前 buffer pool（GB）">
            <Input value={poolGb} onChange={setPoolGb} ariaLabel="buffer pool 大小" />
          </Field>
          <Field label="服务器物理内存（GB）">
            <Input value={serverMemGb} onChange={setServerMemGb} ariaLabel="物理内存" />
          </Field>
          <Field label="逻辑读（次/秒）">
            <Input value={readsPerSecond} onChange={setReadsPerSecond} ariaLabel="读速率" />
          </Field>
          <Field label="写入（行/秒）">
            <Input value={writesPerSecond} onChange={setWritesPerSecond} ariaLabel="写速率" />
          </Field>
          <Field label="随机 IO 延迟（ms）" hint="SSD 约 0.1–0.5">
            <Input value={ioLatencyMs} onChange={setIoLatencyMs} ariaLabel="IO 延迟" />
          </Field>
          <Field label="磁盘可用 IOPS">
            <Input value={diskMaxIops} onChange={setDiskMaxIops} ariaLabel="磁盘 IOPS" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="估算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: VERDICT_COLOR[result.data.verdict], border: 'none' }}>
                {result.data.verdict}
              </span>
              <span className="chip">数据/池子 = {result.data.ratio}×</span>
              <span className="chip">带热点命中 {result.data.hotHitRate}%</span>
              <span className="chip chip-warn">落盘读 {result.data.diskReadsPerSecond} IOPS</span>
              <span className="chip" style={{ color: result.data.ioUtilization > 70 ? 'var(--danger)' : undefined }}>
                磁盘利用率 {result.data.ioUtilization}%
              </span>
              <span className="chip">实际读延迟 ≈ {result.data.effectiveReadMs} ms</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>均匀随机访问命中率</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.uniformHitRate}%</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>= 池子能覆盖的数据比例（最坏情况）</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>带热点的命中率</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.hotHitRate}%</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>真实业务多为访问倾斜，比均匀高</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>刷脏写入 IOPS</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.flushWritesPerSecond}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>每行写入约牵动 1.3 个页（含二级索引/undo）</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>建议池子大小</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.recommendedPoolGb} GB</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>命中率可提到约 {result.data.recommendedHitRate}%</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="my.cnf" action={<Button variant="ghost" onClick={() => void copyIni()}>复制配置</Button>}>
            <ResultBox value={result.data.ini} rows={14} />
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
          <li>命中率用两档近似：均匀随机访问 ≈ 池子覆盖比例，业务有热点时按 sqrt(覆盖比例) 提升，都属于粗估。</li>
          <li>落盘 IOPS = 逻辑读 × (1 − 命中率) + 写入刷脏，未计入 redo 顺序写、binlog 与双写缓冲的额外 IO。</li>
          <li>建议池子取「物理内存 × 0.7」与「数据量」的较小值；专用 DB 机器可到 0.75–0.8，与 PHP 同机则要降到 0.5 以下。</li>
          <li>不解析 <span className="mono">SHOW ENGINE INNODB STATUS</span>，也不评估表膨胀、索引缺失导致的扫描放大——真实值请以命中率计数器为准。</li>
          <li>在线调大 buffer pool 用 <span className="mono">SET GLOBAL innodb_buffer_pool_size</span>，MySQL 5.7+ 支持动态调整，但会短暂卡顿。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
