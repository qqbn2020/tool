import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { ND_FILTERS, computeNd } from './nd'

export default function NdFilterTool() {
  const [baseValue, setBaseValue] = useState('1')
  const [baseUnit, setBaseUnit] = useState('250')
  const [stack, setStack] = useState<number[]>([64])
  const [targetSeconds, setTargetSeconds] = useState('30')

  const toggle = (factor: number) => {
    setStack((current) => (current.includes(factor) ? current.filter((item) => item !== factor) : [...current, factor]))
  }

  const baseSeconds = Number(baseValue) / Number(baseUnit)

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: computeNd({ baseSeconds, factors: stack.length ? stack : [1], targetSeconds: Number(targetSeconds) || 0 }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [baseSeconds, stack, targetSeconds])

  return (
    <ToolLayout title="ND 减光镜快门换算" description="加几档 ND 就是几倍时间，长曝光一次算准">
      <Panel title="基准曝光">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="基准快门（无滤镜时）">
            <Input value={baseValue} onChange={setBaseValue} ariaLabel="基准快门数值" style={{ maxWidth: 120 }} />
          </Field>
          <Select
            value={baseUnit}
            onChange={setBaseUnit}
            ariaLabel="基准快门单位"
            options={[
              { value: '8000', label: '1/8000' },
              { value: '1000', label: '1/1000' },
              { value: '250', label: '1/250' },
              { value: '125', label: '1/125' },
              { value: '60', label: '1/60' },
              { value: '1', label: '1 秒' },
            ]}
            style={{ maxWidth: 120 }}
          />
          <span className="chip">基准 = {Number.isFinite(baseSeconds) && baseSeconds > 0 ? baseSeconds.toFixed(4) + ' s' : '非法'}</span>
        </div>
        <div style={{ marginTop: 12, maxWidth: 260 }}>
          <Field label="目标长曝光时长（秒，留空则跳过反推）" hint="例如想拍 30 秒的丝绢流水">
            <Input value={targetSeconds} onChange={setTargetSeconds} ariaLabel="目标快门秒数" />
          </Field>
        </div>
      </Panel>

      <Panel title="叠加滤镜（可多选）">
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {ND_FILTERS.map((filter) => {
            const active = stack.includes(filter.factor)
            return (
              <button
                key={filter.factor}
                type="button"
                onClick={() => toggle(filter.factor)}
                className={active ? 'chip chip-ok' : 'chip'}
                style={{ cursor: 'pointer', fontFamily: 'inherit', fontSize: 12.5 }}
              >
                {filter.label}
              </button>
            )
          })}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          当前叠加 {stack.length ? stack.join(' × ') : '未选（按无滤镜计算）'}
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="曝光结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip chip-warn">减光 {result.data.stops} 档</span>
              <span className="chip" style={{ color: '#fff', background: '#4338ca', border: 'none' }}>
                快门 {result.data.pretty}
              </span>
              <span className="chip">目标 {targetSeconds || '—'} 秒 → {result.data.requiredLabel}</span>
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="各档位对照表">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>滤镜</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>档数</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>加装后快门</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.rows.map((row) => (
                    <tr key={row.label} style={{ borderTop: '1px solid var(--line)' }}>
                      <td style={{ padding: '6px 8px' }}>{row.label}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.stops}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{row.pretty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>核心公式只有一句：<span className="mono">新快门 = 基准 × 2^档数</span>，ND 标示的倍数（ND64）本身就是 2 的幂，约 6 档。</li>
          <li>ND400 标称并非整数档（log2 400 ≈ 8.64），所以同档位实拍常需要微调 ±1/3 档。</li>
          <li>多片叠加按倍数相乘，同时会叠加偏色与暗角；广角建议用单片或方镜支架。</li>
          <li>胶片长曝光有互易律失效（倒易律失败），需要额外补偿；数码一般不需要，但要开长曝光降噪。</li>
          <li>不算滤镜实际透光率偏差与 ND 标称误差，实拍建议用直方图确认后微调。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
