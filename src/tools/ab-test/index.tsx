import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'
import { fmt } from '../../shared/lib/expr'

/** Abramowitz & Stegun 7.1.26 的 erf 近似，误差 < 1.5e-7 */
const erf = (value: number): number => {
  const sign = value < 0 ? -1 : 1
  const x = Math.abs(value)
  const a1 = 0.254829592
  const a2 = -0.284496736
  const a3 = 1.421413741
  const a4 = -1.453152027
  const a5 = 1.061405429
  const p = 0.3275911
  const t = 1 / (1 + p * x)
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x)
  return sign * y
}

const normalCdf = (z: number): number => 0.5 * (1 + erf(z / Math.SQRT2))
/** 双侧 p 值 */
const twoSidedP = (z: number): number => Math.max(0, Math.min(1, 2 * (1 - normalCdf(Math.abs(z)))))
const pct = (value: number, digits = 3): string => `${(value * 100).toFixed(digits)}%`

export default function AbTestTool() {
  const [visitorsA, setVisitorsA] = useState('10000')
  const [convertA, setConvertA] = useState('520')
  const [visitorsB, setVisitorsB] = useState('10000')
  const [convertB, setConvertB] = useState('575')
  const [twoTailed, setTwoTailed] = useState<'two' | 'one'>('two')

  const out = useMemo(() => {
    const na = Number(visitorsA)
    const ca = Number(convertA)
    const nb = Number(visitorsB)
    const cb = Number(convertB)
    if (!(na > 0) || !(nb > 0) || !(ca >= 0) || !(cb >= 0) || ca > na || cb > nb) {
      return { error: '访客数需大于 0，转化数需在 0 到访客数之间', rows: [] as [string, string][] }
    }
    const pa = ca / na
    const pb = cb / nb
    const pooled = (ca + cb) / (na + nb)
    const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / na + 1 / nb))
    const z = sePooled > 0 ? (pb - pa) / sePooled : 0
    const pTwo = twoSidedP(z)
    const pValue = twoTailed === 'two' ? pTwo : (pb - pa >= 0 ? 1 - normalCdf(z) : normalCdf(z))
    const seDiff = Math.sqrt((pa * (1 - pa)) / na + (pb * (1 - pb)) / nb)
    const zCrit = 1.959964
    const diff = pb - pa
    const lift = pa > 0 ? diff / pa : Number.NaN
    const significant = pValue < 0.05
    const rows: [string, string][] = [
      ['A 组转化率', `${pct(pa)}（${ca} / ${na}）`],
      ['B 组转化率', `${pct(pb)}（${cb} / ${nb}）`],
      ['绝对提升', `${pct(diff, 4)}（${fmt(diff * 10000, 4)} 个万分点）`],
      ['相对提升', Number.isFinite(lift) ? `${lift >= 0 ? '+' : ''}${(lift * 100).toFixed(2)}%` : 'A 组为 0，无法计算'],
      ['合并比例 p', fmt(pooled, 6)],
      ['标准误', fmt(sePooled, 6)],
      ['z 值', fmt(z, 6)],
      ['p 值（' + (twoTailed === 'two' ? '双侧' : '单侧') + '）', fmt(pValue, 6)],
      ['95% 置信区间（差值）', `[${fmt((diff - zCrit * seDiff) * 100, 4)}%, ${fmt((diff + zCrit * seDiff) * 100, 4)}%]`],
      ['结论（α = 0.05）', significant ? `差异显著，B 组${diff >= 0 ? '更好' : '更差'}` : '差异不显著，尚不足以判定优劣'],
      ['样本是否足够', Math.min(na, nb) >= 1000 ? '两组均 ≥ 1000，量级基本够用' : '样本偏少，建议继续积累数据'],
    ]
    return { error: '', rows }
  }, [visitorsA, convertA, visitorsB, convertB, twoTailed])

  return (
    <ToolLayout title="A/B 实验计算" description="两组转化率做两比例 z 检验，看提升是否可能只是随机波动">
      <Panel
        title="两组数据"
        action={
          <Segmented
            value={twoTailed}
            onChange={setTwoTailed}
            options={[
              { value: 'two', label: '双侧检验' },
              { value: 'one', label: '单侧检验' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 20, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 10, minWidth: 180 }}>
            <strong style={{ fontSize: 13 }}>A 组（对照）</strong>
            <Field label="访客数" inline>
              <Input value={visitorsA} onChange={setVisitorsA} ariaLabel="A 访客数" />
            </Field>
            <Field label="转化数" inline>
              <Input value={convertA} onChange={setConvertA} ariaLabel="A 转化数" />
            </Field>
          </div>
          <div className="stack" style={{ gap: 10, minWidth: 180 }}>
            <strong style={{ fontSize: 13 }}>B 组（实验）</strong>
            <Field label="访客数" inline>
              <Input value={visitorsB} onChange={setVisitorsB} ariaLabel="B 访客数" />
            </Field>
            <Field label="转化数" inline>
              <Input value={convertB} onChange={setConvertB} ariaLabel="B 转化数" />
            </Field>
          </div>
        </div>
        <p className="faint" style={{ marginTop: 12 }}>
          z 检验用合并比例算标准误，置信区间用不合并标准误；双侧 p &lt; 0.05 才算在 5% 水平上显著。
        </p>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint">{out.error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {out.rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 240 }}>{label}</td>
                  <td className="mono">{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel title="别踩这些坑">
        <p className="faint" style={{ margin: 0, lineHeight: 1.7 }}>
          一、反复偷看数据、看到显著就停会放大误判率，应事先定好样本量；二、同一实验比较多个指标时要做多重比较校正；三、显著只说明「差异不太可能是随机产生」，不代表业务价值足够大，仍需看绝对提升与成本。
        </p>
      </Panel>
    </ToolLayout>
  )
}
