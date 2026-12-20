import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

interface Ring {
  hk: number
  inner: number
  circumference: number
}

const RINGS: Ring[] = [
  { hk: 6, inner: 14.5, circumference: 45.5 },
  { hk: 7, inner: 14.9, circumference: 46.8 },
  { hk: 8, inner: 15.3, circumference: 48.0 },
  { hk: 9, inner: 15.7, circumference: 49.5 },
  { hk: 10, inner: 16.1, circumference: 50.8 },
  { hk: 11, inner: 16.6, circumference: 52.0 },
  { hk: 12, inner: 17.0, circumference: 53.3 },
  { hk: 13, inner: 17.3, circumference: 54.6 },
  { hk: 14, inner: 17.7, circumference: 55.8 },
  { hk: 15, inner: 18.1, circumference: 57.0 },
  { hk: 16, inner: 18.5, circumference: 58.3 },
  { hk: 17, inner: 18.9, circumference: 59.5 },
  { hk: 18, inner: 19.4, circumference: 60.8 },
  { hk: 19, inner: 19.8, circumference: 62.0 },
  { hk: 20, inner: 20.2, circumference: 63.3 },
  { hk: 21, inner: 20.6, circumference: 64.6 },
  { hk: 22, inner: 21.0, circumference: 65.8 },
  { hk: 23, inner: 21.4, circumference: 67.0 },
  { hk: 24, inner: 21.8, circumference: 68.3 },
]

const usOf = (hk: number) => ((hk + 1) / 2).toFixed(1)

export default function RingSizeTool() {
  const [mode, setMode] = useState<'circumference' | 'inner'>('circumference')
  const [value, setValue] = useState('55')

  const matched = useMemo(() => {
    const target = Number(value)
    if (!Number.isFinite(target) || target <= 0) return null
    const key = mode === 'circumference' ? 'circumference' : 'inner'
    let best = RINGS[0]
    let bestDiff = Math.abs(RINGS[0][key] - target)
    for (const ring of RINGS) {
      const diff = Math.abs(ring[key] - target)
      if (diff < bestDiff) {
        best = ring
        bestDiff = diff
      }
    }
    const index = RINGS.indexOf(best)
    const next = RINGS[Math.min(RINGS.length - 1, index + 1)]
    return { best, diff: bestDiff, next }
  }, [mode, value])

  const report = useMemo(() => {
    if (!matched) return ''
    return [
      `测量方式：${mode === 'circumference' ? '手指周长' : '戒指内径'} ${value} mm`,
      `推荐港号：${matched.best.hk} 号`,
      `对应内径：${matched.best.inner} mm`,
      `对应周长：${matched.best.circumference} mm`,
      `大致美号：US ${usOf(matched.best.hk)}`,
      `大致欧号：${Math.round(matched.best.circumference)}`,
      matched.diff > 0.6 ? `与标准值偏差 ${matched.diff.toFixed(1)} mm，建议再量一次或考虑相邻号` : '与标准值吻合',
    ].join('\n')
  }, [matched, mode, value])

  return (
    <ToolLayout
      title="戒指手寸对照"
      description="用一根线量手指周长，或量现成戒指内径，直接查出该买几号"
    >
      <Panel title="测量">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'circumference', label: '按手指周长 (mm)' },
            { value: 'inner', label: '按戒指内径 (mm)' },
          ]}
        />
        <div style={{ marginTop: 10 }}>
          <Field label={mode === 'circumference' ? '手指周长 (mm)' : '戒指内径 (mm)'} hint="周长约 45–69，内径约 14–22">
            <Input value={value} onChange={setValue} type="number" min={10} max={80} step={0.5} />
          </Field>
        </div>
      </Panel>

      {matched && (
        <Panel title="推荐号数" action={<span className="chip chip-ok">港号 {matched.best.hk}</span>}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
            <span style={{ fontSize: 38, fontWeight: 700 }}>{matched.best.hk}</span>
            <span className="faint">号（港号 / 国内常用）</span>
          </div>
          <table className="data-table">
            <tbody>
              <tr>
                <th>内径</th>
                <td>{matched.best.inner} mm</td>
                <th>周长</th>
                <td>{matched.best.circumference} mm</td>
              </tr>
              <tr>
                <th>大致美号</th>
                <td>US {usOf(matched.best.hk)}</td>
                <th>大致欧号</th>
                <td>{Math.round(matched.best.circumference)}</td>
              </tr>
            </tbody>
          </table>
          <ResultBox value={report} rows={8} />
          {matched.diff > 0.6 && (
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              你填的数值与标准号数差 {matched.diff.toFixed(1)} mm，介于 {matched.best.hk} 号与 {matched.next.hk} 号之间，宽版戒建议选大一号。
            </div>
          )}
        </Panel>
      )}

      <Panel title="完整对照表">
        <table className="data-table">
          <thead>
            <tr>
              <th>港号</th>
              <th>内径 (mm)</th>
              <th>周长 (mm)</th>
              <th>大致美号</th>
              <th>大致欧号</th>
            </tr>
          </thead>
          <tbody>
            {RINGS.map(ring => (
              <tr key={ring.hk} style={matched && matched.best.hk === ring.hk ? { background: 'color-mix(in srgb, var(--accent) 12%, transparent)' } : undefined}>
                <td>{ring.hk}</td>
                <td>{ring.inner}</td>
                <td>{ring.circumference}</td>
                <td>US {usOf(ring.hk)}</td>
                <td>{Math.round(ring.circumference)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="测量建议">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>用无弹性的细线绕手指根部一圈，拉直后量长度即为周长，误差控制在 0.5mm 内。</li>
          <li>手指在傍晚会略微变粗、冬天变细，建议在下午测量并取两次的平均值。</li>
          <li>关节比指根粗的人，要保证戒指能过关节，按关节处周长选号。</li>
          <li>宽版戒（≥6mm）通常要比细版大半号到一号，戴上更舒适。</li>
          <li>各品牌号数标准略有差异，网购前仍以商家提供的尺寸表为准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
