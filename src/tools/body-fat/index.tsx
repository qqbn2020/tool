import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

const BANDS = {
  male: [
    { max: 6, name: '必需脂肪', tone: 'faint' },
    { max: 14, name: '运动员', tone: 'ok' },
    { max: 18, name: '健身', tone: 'ok' },
    { max: 25, name: '正常', tone: 'ok' },
    { max: 100, name: '偏高', tone: 'warn' },
  ],
  female: [
    { max: 14, name: '必需脂肪', tone: 'faint' },
    { max: 21, name: '运动员', tone: 'ok' },
    { max: 25, name: '健身', tone: 'ok' },
    { max: 32, name: '正常', tone: 'ok' },
    { max: 100, name: '偏高', tone: 'warn' },
  ],
}

export default function BodyFatTool() {
  const [sex, setSex] = useState('male')
  const [unit, setUnit] = useState('cm')
  const [height, setHeight] = useState('175')
  const [neck, setNeck] = useState('38')
  const [waist, setWaist] = useState('82')
  const [hip, setHip] = useState('95')
  const [weight, setWeight] = useState('70')
  const [target, setTarget] = useState('15')

  const result = useMemo(() => {
    const h = Number(height)
    const n = Number(neck)
    const w = Number(waist)
    const hp = Number(hip)
    const bw = Number(weight)
    if (![h, n, w].every(value => Number.isFinite(value) && value > 0)) return null
    if (sex === 'female' && !(Number.isFinite(hp) && hp > 0)) return null
    const factor = unit === 'cm' ? 1 : 2.54
    const hc = h * factor
    const nc = n * factor
    const wc = w * factor
    const hpc = hp * factor
    let pct: number
    if (sex === 'male') {
      pct = 495 / (1.0324 - 0.19077 * Math.log10(wc - nc) + 0.15456 * Math.log10(hc)) - 450
    } else {
      pct = 495 / (1.29579 - 0.35004 * Math.log10(wc + hpc - nc) + 0.221 * Math.log10(hc)) - 450
    }
    if (!Number.isFinite(pct)) return null
    pct = Math.max(2, Math.min(70, pct))
    const fatMass = Number.isFinite(bw) && bw > 0 ? (bw * pct) / 100 : null
    const leanMass = fatMass === null ? null : bw - fatMass
    const targetPct = Number(target)
    const targetWeight = leanMass !== null && targetPct > 0 && targetPct < 60 ? leanMass / (1 - targetPct / 100) : null
    const band = BANDS[sex === 'male' ? 'male' : 'female'].find(item => pct < item.max)!
    return { pct, fatMass, leanMass, targetWeight, targetPct, band }
  }, [sex, unit, height, neck, waist, hip, weight, target])

  const report = useMemo(() => {
    if (!result) return '请填写身高、颈围、腰围（女性还需臀围），且数值为正'
    return [
      `性别：${sex === 'male' ? '男' : '女'}，单位：${unit}`,
      `体脂率：${result.pct.toFixed(1)}%`,
      `评级：${result.band.name}`,
      result.fatMass === null ? '' : `脂肪量：${result.fatMass.toFixed(1)} kg`,
      result.leanMass === null ? '' : `瘦体重：${result.leanMass.toFixed(1)} kg`,
      result.targetWeight === null ? '' : `目标体脂 ${result.targetPct}% 对应体重：${result.targetWeight.toFixed(1)} kg`,
    ]
      .filter(Boolean)
      .join('\n')
  }, [result, sex, unit])

  return (
    <ToolLayout
      title="体脂率计算"
      description="用软尺量颈围、腰围（女性加臀围），按美国海军公式估算体脂率，比体重秤的判断更可靠"
    >
      <Panel title="基础信息">
        <div className="grid2">
          <Field label="性别">
            <Select value={sex} onChange={setSex} options={[{ value: 'male', label: '男' }, { value: 'female', label: '女' }]} />
          </Field>
          <Field label="单位">
            <Select value={unit} onChange={setUnit} options={[{ value: 'cm', label: '厘米' }, { value: 'in', label: '英寸' }]} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="身高">
            <Input value={height} onChange={setHeight} type="number" min={80} max={250} step={0.5} />
          </Field>
          <Field label="体重（kg，可留空）">
            <Input value={weight} onChange={setWeight} type="number" min={20} max={250} step={0.1} />
          </Field>
        </div>
      </Panel>

      <Panel title="围度">
        <div className="grid2">
          <Field label="颈围" hint="喉结下方最细处，软尺贴合不勒紧">
            <Input value={neck} onChange={setNeck} type="number" min={15} max={80} step={0.5} />
          </Field>
          <Field label="腰围" hint="男性量肚脐水平，女性量腰部最细处">
            <Input value={waist} onChange={setWaist} type="number" min={40} max={200} step={0.5} />
          </Field>
        </div>
        {sex === 'female' && (
          <Field label="臀围" hint="臀部最丰满处水平一圈">
            <Input value={hip} onChange={setHip} type="number" min={50} max={200} step={0.5} />
          </Field>
        )}
        <Field label="目标体脂率（%）" hint="用于反推目标体重">
          <Input value={target} onChange={setTarget} type="number" min={5} max={45} step={1} />
        </Field>
      </Panel>

      {result && (
        <>
          <Panel title="结果" action={<span className={`chip ${result.band.tone === 'ok' ? 'chip-ok' : ''}`}>{result.band.name}</span>}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 40, fontWeight: 700 }}>{result.pct.toFixed(1)}</span>
              <span className="faint">% 体脂率</span>
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>脂肪量</th>
                  <td>{result.fatMass === null ? '—' : `${result.fatMass.toFixed(1)} kg`}</td>
                  <th>瘦体重</th>
                  <td>{result.leanMass === null ? '—' : `${result.leanMass.toFixed(1)} kg`}</td>
                </tr>
                <tr>
                  <th>目标体脂</th>
                  <td>{result.targetPct}%</td>
                  <th>对应体重</th>
                  <td>{result.targetWeight === null ? '—' : `${result.targetWeight.toFixed(1)} kg`}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="参考区间">
            <table className="data-table">
              <thead>
                <tr>
                  <th>等级</th>
                  <th>男性</th>
                  <th>女性</th>
                </tr>
              </thead>
              <tbody>
                {['必需脂肪', '运动员', '健身', '正常', '偏高'].map((name, index) => {
                  const male = BANDS.male[index]
                  const female = BANDS.female[index]
                  const lower = (bands: typeof BANDS.male, i: number) => (i === 0 ? 2 : bands[i - 1].max)
                  return (
                    <tr key={name}>
                      <td>{name}</td>
                      <td className="mono">
                        {lower(BANDS.male, index)}–{male.max === 100 ? '以上' : male.max}%
                      </td>
                      <td className="mono">
                        {lower(BANDS.female, index)}–{female.max === 100 ? '以上' : female.max}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={8} />
          </Panel>
        </>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>公式为美国海军围度法，误差约 ±3–4%，和 DEXA 相比会略高或略低，但趋势可靠。</li>
          <li>围度要在早晨空腹、自然呼气末测量，同一时间同一姿势，方便比较变化。</li>
          <li>腰围与颈围的差值直接影响结果，量错 1cm 大约带来 0.2–0.5 个百分点的偏差。</li>
          <li>目标体重按「瘦体重不变、只减脂肪」推算，实际减脂会伴随部分肌肉流失，需配合力量训练。</li>
          <li>结果仅作健康参考，不构成医疗建议。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
