import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { planVacuum } from './vacuum'

export default function PostgresVacuumTool() {
  const [liveTuples, setLiveTuples] = useState('20000000')
  const [dailyUpdates, setDailyUpdates] = useState('800000')
  const [dailyDeletes, setDailyDeletes] = useState('100000')
  const [threshold, setThreshold] = useState('50')
  const [scaleFactor, setScaleFactor] = useState('0.2')
  const [naptimeSeconds, setNaptimeSeconds] = useState('60')
  const [vacuumRowsPerSec, setVacuumRowsPerSec] = useState('5000')
  const [tableGB, setTableGB] = useState('12')
  const [fillFactor, setFillFactor] = useState('100')
  const [longestTxnSeconds, setLongestTxnSeconds] = useState('600')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: planVacuum({
          liveTuples: Number(liveTuples),
          dailyUpdates: Number(dailyUpdates),
          dailyDeletes: Number(dailyDeletes),
          threshold: Number(threshold),
          scaleFactor: Number(scaleFactor),
          naptimeSeconds: Number(naptimeSeconds),
          vacuumRowsPerSec: Number(vacuumRowsPerSec),
          tableGB: Number(tableGB),
          fillFactor: Number(fillFactor),
          longestTxnSeconds: Number(longestTxnSeconds),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [liveTuples, dailyUpdates, dailyDeletes, threshold, scaleFactor, naptimeSeconds, vacuumRowsPerSec, tableGB, fillFactor, longestTxnSeconds])

  return (
    <ToolLayout title="PostgreSQL 清理阈值测算" description="autovacuum 到底什么时候才会来、表会膨胀成什么样">
      <Panel title="表与变更量">
        <div className="grid2">
          <Field label="表行数（活元组）">
            <Input value={liveTuples} onChange={setLiveTuples} ariaLabel="表行数" />
          </Field>
          <Field label="每日更新行数">
            <Input value={dailyUpdates} onChange={setDailyUpdates} ariaLabel="每日更新" />
          </Field>
          <Field label="每日删除行数">
            <Input value={dailyDeletes} onChange={setDailyDeletes} ariaLabel="每日删除" />
          </Field>
          <Field label="表大小（GB）">
            <Input value={tableGB} onChange={setTableGB} ariaLabel="表大小" />
          </Field>
          <Field label="fillfactor（%）">
            <Input value={fillFactor} onChange={setFillFactor} ariaLabel="fillfactor" />
          </Field>
          <Field label="最长事务时长（秒）" hint="长事务会卡住死元组回收">
            <Input value={longestTxnSeconds} onChange={setLongestTxnSeconds} ariaLabel="最长事务时长" />
          </Field>
        </div>
      </Panel>

      <Panel title="autovacuum 参数">
        <div className="grid2">
          <Field label="vacuum_threshold">
            <Input value={threshold} onChange={setThreshold} ariaLabel="vacuum threshold" />
          </Field>
          <Field label="vacuum_scale_factor">
            <Input value={scaleFactor} onChange={setScaleFactor} ariaLabel="scale factor" />
          </Field>
          <Field label="naptime（秒）">
            <Input value={naptimeSeconds} onChange={setNaptimeSeconds} ariaLabel="naptime" />
          </Field>
          <Field label="单次清理速度（行/秒）" hint="受 cost_delay / cost_limit 限制，机械盘常 1000~3000">
            <Input value={vacuumRowsPerSec} onChange={setVacuumRowsPerSec} ariaLabel="清理速度" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="测算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#1e40af', border: 'none' }}>
                阈值 {Math.round(result.data.triggerTuples).toLocaleString()} 行
              </span>
              <span className="chip">
                {Number.isFinite(result.data.triggerIntervalHours) ? '每 ' + result.data.triggerIntervalHours.toFixed(1) + ' 小时触发' : '几乎不触发'}
              </span>
              <span className="chip chip-warn">死元组 {(result.data.deadRatio * 100).toFixed(0)}%</span>
              <span className="chip">膨胀至 {result.data.bloatedGB.toFixed(2)} GB</span>
              <span className="chip">单次 {(result.data.vacuumSeconds / 60).toFixed(1)} 分钟</span>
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

          <Panel title="建议设置">
            <pre className="mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{[
              '# 全局（postgresql.conf）',
              'autovacuum = on',
              'autovacuum_naptime = ' + naptimeSeconds + 's',
              'autovacuum_vacuum_cost_limit = 2000   # 默认 200，太低导致清理永远跟不上',
              'autovacuum_vacuum_cost_delay = 2ms',
              'autovacuum_max_workers = 4',
              '',
              '# 该表单独设置（大表不要用全局 0.2）',
              "ALTER TABLE your_table SET (autovacuum_vacuum_scale_factor = " + result.data.recommendedScaleFactor +
                ', autovacuum_vacuum_threshold = ' + result.data.recommendedThreshold + ');',
              '',
              '# 频繁更新列可降填充度，给 HOT 更新留空间',
              Number(fillFactor) > 90 ? 'ALTER TABLE your_table SET (fillfactor = 80);' : '-- fillfactor 已合理',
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
          <li>MVCC 下 UPDATE 等于「插新行 + 旧行标记死」，所以死元组由更新和删除共同产生，热表膨胀极快。</li>
          <li>触发式：死元组数 &gt; threshold + scale_factor × 活元组。默认 0.2 对千万级大表等于永不触发，这是 PG 膨胀的第一大坑。</li>
          <li>vacuum 只把页标记为可复用，不归还操作系统；要真正缩容得用 VACUUM FULL（锁表）或 pg_repack。</li>
          <li>长事务、未提交的只读事务、复制槽（replication slot）都会卡住 xmin，导致死元组无法回收——清理在跑但毫无效果。</li>
          <li>膨胀体积是按死元组比例与 fillfactor 粗略放大，真实膨胀需用 pgstattuple 或 bloat 查询确认。</li>
          <li>不建模 autovacuum 的 IO 成本模型细节（cost_delay 与脏页比例相关），实际速度会有数倍波动。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
