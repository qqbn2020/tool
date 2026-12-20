import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'

type Climate = 'cool' | 'normal' | 'hot' | 'veryhot'
type Sex = 'male' | 'female'

const CLIMATE_BONUS: Record<Climate, number> = { cool: -0.2, normal: 0, hot: 0.4, veryhot: 0.8 }

export default function WaterIntakeTool() {
  const [weight, setWeight] = useState('70')
  const [sex, setSex] = useState<Sex>('male')
  const [exercise, setExercise] = useState('45')
  const [climate, setClimate] = useState<Climate>('normal')
  const [coffee, setCoffee] = useState('2')
  const [cups, setCups] = useState('250')

  const out = useMemo(() => {
    const kg = Math.max(20, Number(weight) || 70)
    // 基础量：30–35 ml/kg，女性取低值，男性取高值
    const base = kg * (sex === 'male' ? 33 : 30)
    const sport = (Math.max(0, Number(exercise) || 0) / 30) * 350
    const climateExtra = base * CLIMATE_BONUS[climate]
    const caffeine = Math.max(0, Number(coffee) || 0) * 40
    const total = Math.max(1000, base + sport + climateExtra + caffeine)
    const cupMl = Math.max(100, Number(cups) || 250)
    const cupCount = total / cupMl

    // 分时段：起床后 300ml，其余按 2 小时左右分摊到 21 点
    const slots: string[] = []
    const awake = 14
    for (let i = 0; i < 7; i += 1) {
      const hour = 7 + i * 2
      const amount = Math.round((total - 300) / 7 / 10) * 10
      slots.push(`${String(hour).padStart(2, '0')}:00  约 ${amount} ml`)
    }

    return {
      base,
      sport,
      climateExtra,
      caffeine,
      total,
      cupCount,
      slots,
      mLperKg: total / kg,
      text: `建议每日饮水 ≈ ${Math.round(total)} ml（约 ${cupCount.toFixed(1)} 杯 × ${cupMl} ml）
  · 基础（${(sex === 'male' ? 33 : 30)} ml/kg × ${kg} kg）= ${Math.round(base)} ml
  · 运动 ${Math.max(0, Number(exercise) || 0)} 分钟 ≈ +${Math.round(sport)} ml
  · 气温修正 ≈ ${climateExtra >= 0 ? '+' : ''}${Math.round(climateExtra)} ml
  · 咖啡因 ${Math.max(0, Number(coffee) || 0)} 杯 ≈ +${Math.round(caffeine)} ml
  · 折合 ${(total / kg).toFixed(1)} ml/kg（清醒 ${awake} 小时）

分时段参考：
${slots.map((line) => `  ${line}`).join('\n')}`,
    }
  }, [climate, coffee, cups, exercise, sex, weight])

  return (
    <ToolLayout title="每日饮水量计算" description="常见的「每天 8 杯水」是拍出来的数字：体重、运动与气温都会明显改变需求，喝太多同样有风险">
      <Panel title="个人信息">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="体重（kg）" inline>
            <Input value={weight} onChange={setWeight} type="number" min={20} max={200} step={1} ariaLabel="体重" style={{ width: 120 }} />
          </Field>
          <Field label="性别" inline>
            <Segmented
              value={sex}
              onChange={(value) => setSex(value as Sex)}
              options={[
                { value: 'male', label: '男' },
                { value: 'female', label: '女' },
              ]}
            />
          </Field>
          <Field label="运动时长（分钟/天）" inline>
            <Input value={exercise} onChange={setExercise} type="number" min={0} max={300} step={15} ariaLabel="运动时长" style={{ width: 130 }} />
          </Field>
        </div>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="气温" inline>
            <Select
              value={climate}
              onChange={(value) => setClimate(value as Climate)}
              options={[
                { value: 'cool', label: '凉爽（< 15℃）' },
                { value: 'normal', label: '常温（15–25℃）' },
                { value: 'hot', label: '炎热（25–32℃）' },
                { value: 'veryhot', label: '酷热（> 32℃）' },
              ]}
              ariaLabel="气温"
            />
          </Field>
          <Field label="咖啡 / 浓茶（杯/天）" inline>
            <Input value={coffee} onChange={setCoffee} type="number" min={0} max={10} step={1} ariaLabel="咖啡杯数" style={{ width: 120 }} />
          </Field>
          <Field label="杯子容量（ml）" inline>
            <Input value={cups} onChange={setCups} type="number" min={100} max={1000} step={50} ariaLabel="杯子容量" style={{ width: 120 }} />
          </Field>
        </div>
      </Panel>

      <Panel title="结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 220 }}>建议每日饮水</td>
              <td className="mono" style={{ fontWeight: 600 }}>{Math.round(out.total)} ml（{out.cupCount.toFixed(1)} 杯）</td>
            </tr>
            <tr><td>基础量</td><td className="mono">{Math.round(out.base)} ml</td></tr>
            <tr><td>运动补水</td><td className="mono">+{Math.round(out.sport)} ml</td></tr>
            <tr><td>气温修正</td><td className="mono">{out.climateExtra >= 0 ? '+' : ''}{Math.round(out.climateExtra)} ml</td></tr>
            <tr><td>咖啡因利尿补偿</td><td className="mono">+{Math.round(out.caffeine)} ml</td></tr>
            <tr><td>折合每公斤体重</td><td className="mono">{out.mLperKg.toFixed(1)} ml/kg</td></tr>
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          一次性猛灌超过 1 L 会稀释血钠，运动后建议少量多次、配合电解质；心肾功能异常者按医嘱调整。
        </p>
      </Panel>

      <Panel title="分时段参考">
        <ResultBox value={out.text} rows={16} />
      </Panel>
    </ToolLayout>
  )
}
