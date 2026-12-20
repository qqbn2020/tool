import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select, Segmented } from '../../shared/components/Controls'
import { fmt } from '../../shared/lib/expr'

const Z_TABLE: Record<string, number> = {
  '0.90': 1.6448536,
  '0.95': 1.959964,
  '0.98': 2.3263479,
  '0.99': 2.5758293,
  '0.999': 3.2905267,
}

type Mode = 'mean' | 'prop' | 'size'

export default function CiCalcTool() {
  const [mode, setMode] = useState<Mode>('mean')
  const [level, setLevel] = useState('0.95')
  const [mean, setMean] = useState('72.4')
  const [sd, setSd] = useState('9.8')
  const [n, setN] = useState('120')
  const [hits, setHits] = useState('37')
  const [total, setTotal] = useState('200')
  const [margin, setMargin] = useState('0.03')
  const [population, setPopulation] = useState('')

  const out = useMemo(() => {
    const z = Z_TABLE[level] ?? Z_TABLE['0.95']
    const rows: [string, string][] = [['置信水平', `${(Number(level) * 100).toFixed(1)}%（z = ${z.toFixed(4)}）`]]
    let error = ''
    if (mode === 'mean') {
      const m = Number(mean)
      const s = Number(sd)
      const size = Number(n)
      if (!(size > 1) || !Number.isFinite(m) || !(s >= 0)) error = '样本量需大于 1，标准差不能为负'
      else {
        const se = s / Math.sqrt(size)
        const half = z * se
        rows.push(['样本均值', fmt(m)])
        rows.push(['标准误 SE = s/√n', fmt(se)])
        rows.push(['误差范围 ±', fmt(half)])
        rows.push(['置信区间', `[${fmt(m - half)}, ${fmt(m + half)}]`])
        rows.push(['置信区间宽度', fmt(2 * half)])
        rows.push(['自由度', String(size - 1)])
        if (size < 30) rows.push(['提醒', 'n < 30 时 z 近似偏乐观，严格做法应改用 t 分布'])
      }
    } else if (mode === 'prop') {
      const k = Number(hits)
      const count = Number(total)
      if (!(count > 0) || !(k >= 0) || k > count) error = '成功次数需在 0 到总次数之间'
      else {
        const p = k / count
        const se = Math.sqrt((p * (1 - p)) / count)
        const half = z * se
        const denom = 1 + (z * z) / count
        const center = (p + (z * z) / (2 * count)) / denom
        const wHalf = (z * Math.sqrt((p * (1 - p)) / count + (z * z) / (4 * count * count))) / denom
        rows.push(['样本比例', `${fmt(p * 100, 6)}%（${k} / ${count} 次）`])
        rows.push(['标准误', fmt(se)])
        rows.push(['Wald 区间', `[${fmt(Math.max(0, p - half) * 100, 4)}%, ${fmt(Math.min(1, p + half) * 100, 4)}%]`])
        rows.push(['Wilson 区间（推荐）', `[${fmt(Math.max(0, center - wHalf) * 100, 4)}%, ${fmt(Math.min(1, center + wHalf) * 100, 4)}%]`])
        rows.push(['误差范围 ±', `${fmt(wHalf * 100, 4)} 个百分点`])
      }
    } else {
      const e = Number(margin)
      const pop = population.trim() ? Number(population) : 0
      if (!(e > 0) || e >= 1) error = '误差范围需在 0 与 1 之间（如 0.03 表示 ±3%）'
      else {
        const p = 0.5
        let needed = Math.ceil((z * z * p * (1 - p)) / (e * e))
        rows.push(['按最大方差估算（p = 0.5）', `${needed} 份`])
        rows.push(['误差范围', `±${(e * 100).toFixed(2)}%`])
        if (pop > 0) {
          needed = Math.ceil(needed / (1 + (needed - 1) / pop))
          rows.push(['有限总体校正（N = ' + pop + '）', `${needed} 份`])
        }
        rows.push(['经验参考', '误差 ±5% 约需 385 份，±3% 约需 1068 份，±1% 约需 9604 份'])
      }
    }
    return { rows, error }
  }, [mode, level, mean, sd, n, hits, total, margin, population])

  return (
    <ToolLayout title="置信区间与样本量" description="均值 / 比例区间一键算，也能按目标误差反推需要多少样本">
      <Panel
        title="计算类型"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'mean', label: '均值区间' },
              { value: 'prop', label: '比例区间' },
              { value: 'size', label: '样本量' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="置信水平" inline>
            <Select
              value={level}
              onChange={setLevel}
              options={[
                { value: '0.90', label: '90%' },
                { value: '0.95', label: '95%' },
                { value: '0.98', label: '98%' },
                { value: '0.99', label: '99%' },
                { value: '0.999', label: '99.9%' },
              ]}
              ariaLabel="置信水平"
            />
          </Field>
          {mode === 'mean' && (
            <>
              <Field label="样本均值" inline>
                <Input value={mean} onChange={setMean} ariaLabel="样本均值" />
              </Field>
              <Field label="样本标准差 s" inline>
                <Input value={sd} onChange={setSd} ariaLabel="标准差" />
              </Field>
              <Field label="样本量 n" inline>
                <Input value={n} onChange={setN} ariaLabel="样本量" />
              </Field>
            </>
          )}
          {mode === 'prop' && (
            <>
              <Field label="成功次数" inline>
                <Input value={hits} onChange={setHits} ariaLabel="成功次数" />
              </Field>
              <Field label="总次数" inline>
                <Input value={total} onChange={setTotal} ariaLabel="总次数" />
              </Field>
            </>
          )}
          {mode === 'size' && (
            <>
              <Field label="目标误差范围" hint="0.03 = ±3%" inline>
                <Input value={margin} onChange={setMargin} ariaLabel="误差范围" />
              </Field>
              <Field label="总体大小（选填）" hint="填了会做有限总体校正" inline>
                <Input value={population} onChange={setPopulation} ariaLabel="总体大小" />
              </Field>
            </>
          )}
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint">{out.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {out.rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 260 }}>{label}</td>
                  <td className="mono">{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="口径说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.7 }}>
          95% 置信区间的含义是：重复抽样很多次时，约 95% 的区间会包含真实参数，而不是「真实值有 95% 概率落在区间内」。比例区间在样本量小或比例接近 0 / 1 时 Wald 公式会跑偏，此时看 Wilson 区间。
        </p>
      </Panel>
    </ToolLayout>
  )
}
