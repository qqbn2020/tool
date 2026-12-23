import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planBackup } from './backup'

export default function BackupWindowTool() {
  const [databaseGB, setDatabaseGB] = useState('200')
  const [dailyChangeRatio, setDailyChangeRatio] = useState('0.08')
  const [compressionRatio, setCompressionRatio] = useState('4')
  const [throughputMBps, setThroughputMBps] = useState('120')
  const [windowHours, setWindowHours] = useState('4')
  const [fullRetention, setFullRetention] = useState('7')
  const [incrementalRetentionDays, setIncrementalRetentionDays] = useState('7')
  const [rtoMinutes, setRtoMinutes] = useState('120')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planBackup({
          databaseGB: Number(databaseGB),
          dailyChangeRatio: Number(dailyChangeRatio),
          compressionRatio: Number(compressionRatio),
          throughputMBps: Number(throughputMBps),
          windowHours: Number(windowHours),
          fullRetention: Number(fullRetention),
          incrementalRetentionDays: Number(incrementalRetentionDays),
          rtoMinutes: Number(rtoMinutes),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [databaseGB, dailyChangeRatio, compressionRatio, throughputMBps, windowHours, fullRetention, incrementalRetentionDays, rtoMinutes])

  return (
    <ToolLayout title="备份窗口测算" description="全备要几小时、塞不塞得进凌晨窗口、存储要多少，一次算清">
      <Panel title="数据与链路">
        <div className="grid2">
          <Field label="数据库总大小（GB）">
            <Input value={databaseGB} onChange={setDatabaseGB} ariaLabel="数据库大小" />
          </Field>
          <Field label="日变更比例（0~1）" hint="每日新增+修改的行占比，决定增量体积">
            <Input value={dailyChangeRatio} onChange={setDailyChangeRatio} ariaLabel="日变更比例" />
          </Field>
          <Field label="压缩比（原始 ÷ 压缩后）" hint="文本 3~6，已压缩数据接近 1">
            <Input value={compressionRatio} onChange={setCompressionRatio} ariaLabel="压缩比" />
          </Field>
          <Field label="备份吞吐（MB/s）" hint="实测值；单线程 mysqldump 常只有 20~60">
            <Input value={throughputMBps} onChange={setThroughputMBps} ariaLabel="备份吞吐" />
          </Field>
        </div>
      </Panel>

      <Panel title="窗口与保留">
        <div className="grid2">
          <Field label="备份窗口（小时）">
            <Input value={windowHours} onChange={setWindowHours} ariaLabel="备份窗口" />
          </Field>
          <Field label="全备保留份数">
            <Input value={fullRetention} onChange={setFullRetention} ariaLabel="全备保留份数" />
          </Field>
          <Field label="增量保留天数">
            <Input value={incrementalRetentionDays} onChange={setIncrementalRetentionDays} ariaLabel="增量保留天数" />
          </Field>
          <Field label="目标 RTO（分钟）" hint="从故障到可对外服务"
            >
            <Input value={rtoMinutes} onChange={setRtoMinutes} ariaLabel="RTO 分钟" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="测算结论">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: result.data.fullFits ? '#15803d' : '#dc2626', border: 'none' }}>
                全备 {result.data.fullHours.toFixed(2)} h / 窗口 {windowHours} h
              </span>
              <span className="chip">压缩后 {result.data.fullSizeGB.toFixed(1)} GB</span>
              <span className="chip">增量 {(result.data.incrementalHours * 60).toFixed(0)} 分钟</span>
              <span className="chip chip-warn">存储 {result.data.storageGB.toFixed(1)} GB</span>
              <span className="chip">恢复约 {(result.data.restoreHours * 60).toFixed(0)} 分钟</span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.9 }}>{result.data.verdict}</div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>全备耗时 / 余量</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.fullHours.toFixed(2)} h / {result.data.fullSlackHours.toFixed(2)} h</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>刚好装进窗口所需吞吐</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.ceil(result.data.requiredThroughputMBps)} MB/s</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>单个增量体积</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.incrementalSizeGB.toFixed(2)} GB</td>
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

          <Panel title="推荐策略">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{[
              '# 每周日 02:00 全备（物理备份 + zstd）',
              '0 2 * * 0  xtrabackup --backup --compress=zstd --parallel=4 --target-dir=/backup/full/$(date +\\%F)',
              '',
              '# 周一至周六 02:00 增量',
              '0 2 * * 1-6  xtrabackup --backup --incremental-basedir=/backup/full/latest --compress=zstd --target-dir=/backup/inc/$(date +\\%F)',
              '',
              '# binlog 保留 ' + Math.max(7, Number(incrementalRetentionDays)) + ' 天，用于 PITR',
              'binlog_expire_logs_seconds = ' + Math.max(7, Number(incrementalRetentionDays)) * 86400,
              '',
              '# 每月做一次恢复演练，记录真实 RTO',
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
          <li>耗时 = 压缩后体积 ÷ 吞吐。物理备份（xtrabackup）常比逻辑备份（mysqldump）快 3~10 倍，因为不经过 SQL 层解析。</li>
          <li>增量体积按「全备体积 × 日变更比例」粗估，实际还取决于页分裂、二级索引更新与表空间碎片。</li>
          <li>恢复耗时按备份吞吐的 70% 估算，并叠加一半 RTO 作为解压与校验开销；真实恢复往往比备份慢，因为要回放 binlog。</li>
          <li>存储只算主子副本一份；生产至少要在异地/对象存储再放一份，3-2-1 原则不能省。</li>
          <li>不建模备份期间的锁与业务影响：mysqldump 默认 --lock-tables 会锁表，务必加 --single-transaction。</li>
          <li>本工具不判断备份是否可恢复——只有真正演练过恢复的备份才算数。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
