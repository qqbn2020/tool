import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const LEVELS = [
  { value: '1.2', label: '久坐（几乎不运动）' },
  { value: '1.375', label: '轻度（每周 1–3 次）' },
  { value: '1.55', label: '中度（每周 3–5 次）' },
  { value: '1.725', label: '高强度（每周 6–7 次）' },
  { value: '1.9', label: '极高（体力工作 / 双练）' },
]

interface TdeeRow {
  name: string
  kcal: number
  note: string
}

interface MacroRow {
  name: string
  grams: number
  note: string
}

interface TdeeOut {
  error: string
  bmr: number
  tdee: number
  bmi: string
  rows: TdeeRow[]
  macros: MacroRow[]
}

const EMPTY: TdeeOut = { error: '', bmr: 0, tdee: 0, bmi: '0', rows: [], macros: [] }

export default function TdeeCalcTool() {
  const [sex, setSex] = useState<'male' | 'female'>('male')
  const [age, setAge] = useState('34')
  const [height, setHeight] = useState('175')
  const [weight, setWeight] = useState('70')
  const [level, setLevel] = useState('1.375')

  const out = useMemo<TdeeOut>(() => {
    const years = Number(age)
    const cm = Number(height)
    const kg = Number(weight)
    const factor = Number(level)
    if (![years, cm, kg, factor].every((value) => Number.isFinite(value)) || years <= 0 || cm <= 0 || kg <= 0) {
      return { ...EMPTY, error: '请填写有效的年龄、身高与体重' }
    }
    const bmr = 10 * kg + 6.25 * cm - 5 * years + (sex === 'male' ? 5 : -161)
    const tdee = bmr * factor
    const bmi = kg / (cm / 100) ** 2
    const rows: TdeeRow[] = [
      { name: '维持体重', kcal: Math.round(tdee), note: '吃这么多体重基本不变' },
      { name: '温和减脂（-15%）', kcal: Math.round(tdee * 0.85), note: '每周约减 0.3–0.5 kg' },
      { name: '积极减脂（-25%）', kcal: Math.round(tdee * 0.75), note: '掉秤快，注意保住肌肉' },
      { name: '干净增肌（+10%）', kcal: Math.round(tdee * 1.1), note: '长肌肉为主，脂肪少涨' },
    ]
    const protein = kg * 1.8
    const fat = kg * 0.9
    const carb = Math.max(0, (tdee - protein * 4 - fat * 9) / 4)
    return {
      error: '',
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      bmi: bmi.toFixed(1),
      rows,
      macros: [
        { name: '蛋白质', grams: Math.round(protein), note: '1.8 g/kg，减脂期可到 2.2' },
        { name: '脂肪', grams: Math.round(fat), note: '0.9 g/kg，别低于 0.6 以免影响激素' },
        { name: '碳水', grams: Math.round(carb), note: '剩余热量都给碳水，训练日可多加' },
      ] satisfies MacroRow[],
    }
  }, [sex, age, height, weight, level])

  return (
    <ToolLayout title="基础代谢与每日消耗" description="先知道自己一天烧多少卡，再决定吃多少——减脂的第一性原理">
      <Panel
        title="身体数据"
        action={
          <Segmented
            value={sex}
            onChange={(value) => setSex(value as 'male' | 'female')}
            options={[
              { value: 'male', label: '男' },
              { value: 'female', label: '女' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="年龄" inline>
            <Input value={age} onChange={setAge} type="number" min={1} ariaLabel="年龄" />
          </Field>
          <Field label="身高（cm）" inline>
            <Input value={height} onChange={setHeight} type="number" min={1} ariaLabel="身高" />
          </Field>
          <Field label="体重（kg）" inline>
            <Input value={weight} onChange={setWeight} type="number" min={1} ariaLabel="体重" />
          </Field>
        </div>
        <Field label="活动水平" hint="系数乘在基础代谢上">
          <select
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            className="mono"
            style={{ width: '100%', padding: '8px 10px', background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
            aria-label="活动水平"
          >
            {LEVELS.map((item) => (
              <option key={item.value} value={item.value}>{item.label}（×{item.value}）</option>
            ))}
          </select>
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <table className="data-table">
              <tbody>
                <tr>
                  <td style={{ width: 200 }}>基础代谢 BMR</td>
                  <td className="mono">{out.bmr} kcal/天（躺着不动也要烧掉的）</td>
                </tr>
                <tr>
                  <td>每日总消耗 TDEE</td>
                  <td className="mono">{out.tdee} kcal/天</td>
                </tr>
                <tr>
                  <td>BMI</td>
                  <td className="mono">{out.bmi}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="目标热量">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 200 }}>目标</th>
                  <th style={{ width: 140 }}>每日热量</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map((row) => (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td className="mono">{row.kcal} kcal</td>
                    <td className="faint" style={{ fontSize: 13 }}>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="维持期的营养素分配">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>营养素</th>
                  <th style={{ width: 120 }}>每日克数</th>
                  <th>依据</th>
                </tr>
              </thead>
              <tbody>
                {out.macros.map((row) => (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td className="mono">{row.grams} g</td>
                    <td className="faint" style={{ fontSize: 13 }}>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              Mifflin-St Jeor 误差通常在 ±10% 内；算出的是估算值，实测两周体重趋势再微调更靠谱。
              长期低于 BMR 会掉肌肉与代谢，别把热量缺口开太狠。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
