import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'
import { computeSlo, downtimeTable } from './slo'

const STATE_COLOR: Record<string, string> = {
  充裕: '#15803d',
  正常: '#0ea5e9',
  偏紧: '#b45309',
  已耗尽: '#dc2626',
}

export default function SloBudgetTool() {
  const [targetPercent, setTargetPercent] = useState('99.9')
  const [windowDays, setWindowDays] = useState('30')
  const [totalRequests, setTotalRequests] = useState('10000000')
  const [elapsedPercent, setElapsedPercent] = useState('40')
  const [failedRequests, setFailedRequests] = useState('5000')

  const result = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: computeSlo({
          targetPercent: Number(targetPercent),
          windowDays: Number(windowDays),
          totalRequests: Number(totalRequests),
          elapsedPercent: Number(elapsedPercent),
          failedRequests: Number(failedRequests),
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [targetPercent, windowDays, totalRequests, elapsedPercent, failedRequests])

  const downtime = useMemo(() => {
    const target = Number(targetPercent)
    const days = Number(windowDays)
    if (!Number.isFinite(target) || target <= 0 || target >= 100 || !Number.isFinite(days) || days <= 0) return []
    return downtimeTable(target, days)
  }, [targetPercent, windowDays])

  return (
    <ToolLayout title="SLO 错误预算计算" description="把可用性目标换算成允许失败数与剩余预算，判断现在该不该发布">
      <Panel title="参数">
        <div className="grid2">
          <Field label="SLO 目标（%）" hint="如 99.9">
            <Input value={targetPercent} onChange={setTargetPercent} ariaLabel="SLO 目标" />
          </Field>
          <Field label="统计窗口（天）">
            <Input value={windowDays} onChange={setWindowDays} ariaLabel="窗口天数" />
          </Field>
          <Field label="窗口内总请求数">
            <Input value={totalRequests} onChange={setTotalRequests} ariaLabel="总请求数" />
          </Field>
          <Field label="已过时间（%）" hint="窗口走到第几成">
            <Input value={elapsedPercent} onChange={setElapsedPercent} ariaLabel="时间进度" />
          </Field>
          <Field label="已失败请求数">
            <Input value={failedRequests} onChange={setFailedRequests} ariaLabel="失败请求数" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="预算状态">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <span className="chip" style={{ color: '#fff', background: STATE_COLOR[result.data.budgetState], border: 'none' }}>
                {result.data.budgetState}
              </span>
              <span className="chip">允许失败 {result.data.allowedFailures.toLocaleString()}</span>
              <span className="chip chip-warn">已用 {result.data.usedFailures.toLocaleString()}（{result.data.usedPercent}%）</span>
              <span className="chip chip-ok">剩余 {result.data.remainingFailures.toLocaleString()}（{result.data.remainingPercent}%）</span>
            </div>
            <div style={{ height: 14, background: 'var(--surface-alt, #eef2f7)', borderRadius: 7, overflow: 'hidden' }}>
              <div
                style={{
                  width: Math.min(100, result.data.usedPercent) + '%',
                  height: '100%',
                  background: STATE_COLOR[result.data.budgetState],
                }}
              />
            </div>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>进度条 = 已用预算占比（{result.data.usedPercent}%）</div>
          </Panel>

          <Panel title="关键指标">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <tbody>
                  {[
                    ['当前可用性', result.data.currentAvailability + '%'],
                    ['当前错误率', result.data.currentErrorRate + '%'],
                    ['燃烧速率（预算消耗 / 时间进度）', result.data.burnRate + '×'],
                    ['按当前速率耗尽时间', result.data.hoursToExhaust === null ? '不会耗尽' : result.data.hoursToExhaust + ' 小时'],
                  ].map(([label, value]) => (
                    <tr key={label} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="faint" style={{ padding: '8px 10px' }}>{label}</td>
                      <td className="mono" style={{ padding: '8px 10px' }}>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {downtime.length > 0 && (
            <Panel title="这个目标允许的停机时长">
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr className="faint">
                      <th style={{ textAlign: 'left', padding: '6px 8px' }}>口径</th>
                      <th style={{ textAlign: 'right', padding: '6px 8px' }}>允许不可用（分钟）</th>
                    </tr>
                  </thead>
                  <tbody>
                    {downtime.map((row) => (
                      <tr key={row.label} style={{ borderTop: '1px solid var(--line)' }}>
                        <td style={{ padding: '6px 8px' }}>{row.label}</td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.minutes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          <Panel title="建议与风险">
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
          <li>允许失败数 = 总请求 × (1 − 目标)，按「请求数口径」算；如果你的 SLO 用「时间口径」（按分钟可用），改用下面的停机时长表。</li>
          <li>燃烧速率 = 已用预算百分比 ÷ 已过时间百分比；1× 表示消耗速度与时间同步，&gt;1 就是在超前花预算。</li>
          <li>耗尽时间是按「当前失败速率恒定」外推的，只能用作预警，不能当预测。</li>
          <li>停机时长表按线性折算（窗口 / 月 / 周 / 天），不考虑流量时段差异——凌晨挂掉和双十一挂掉实际影响完全不同。</li>
          <li>只做算术，不接监控系统，也不能替代多窗口燃烧率告警（1h/6h/3d 那套规则）。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
