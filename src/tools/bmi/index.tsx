import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const ACTIVITY: { value: string; label: string; factor: number }[] = [
  { value: '1.2', label: '久坐少动', factor: 1.2 },
  { value: '1.375', label: '轻度活动（每周 1–3 次）', factor: 1.375 },
  { value: '1.55', label: '中度活动（每周 3–5 次）', factor: 1.55 },
  { value: '1.725', label: '高强度（每周 6–7 次）', factor: 1.725 },
  { value: '1.9', label: '专业训练 / 体力劳动', factor: 1.9 },
]

const round = (value: number): string => (Number.isFinite(value) ? String(Number(value.toFixed(1))) : '—')

export default function BmiTool() {
  const [height, setHeight] = useState('175')
  const [weight, setWeight] = useState('70')
  const [age, setAge] = useState('30')
  const [sex, setSex] = useState<'male' | 'female'>('male')
  const [activity, setActivity] = useState('1.375')

  const { rows, error } = useMemo(() => {
    const h = Number(height) / 100
    const w = Number(weight)
    const a = Number(age)
    if (!(h > 0) || !(w > 0) || !(a > 0)) return { rows: [] as [string, string][], error: '身高、体重、年龄都需要大于 0' }
    const bmi = w / (h * h)
    const level =
      bmi < 18.5 ? '偏瘦' : bmi < 24 ? '正常' : bmi < 28 ? '超重' : bmi < 32 ? '肥胖 I 级' : bmi < 37 ? '肥胖 II 级' : '肥胖 III 级'
    const lower = 18.5 * h * h
    const upper = 23.9 * h * h
    const ideal = 22 * h * h
    const bmr = sex === 'male' ? 10 * w + 6.25 * Number(height) - 5 * a + 5 : 10 * w + 6.25 * Number(height) - 5 * a - 161
    const factor = ACTIVITY.find((item) => item.value === activity)?.factor ?? 1.375
    const tdee = bmr * factor
    const target = bmi > 24 ? ideal : w
    return {
      error: '',
      rows: [
        ['BMI', `${round(bmi)}（${level}）`],
        ['中国成人分级参考', '＜18.5 偏瘦 / 18.5–23.9 正常 / 24–27.9 超重 / ≥28 肥胖'],
        ['健康体重区间（BMI 18.5–23.9）', `${round(lower)} – ${round(upper)} kg`],
        ['理想体重（BMI 22）', `${round(ideal)} kg`],
        ['体型判定', bmi > 24 ? '建议减重' : bmi < 18.5 ? '建议增重' : '保持现状'],
        ['基础代谢 BMR', `${round(bmr)} kcal/天`],
        ['每日总消耗 TDEE', `${round(tdee)} kcal/天`],
        ['减脂参考摄入', `${round(tdee - 400)} kcal/天`],
        ['增肌参考摄入', `${round(tdee + 300)} kcal/天`],
        ['目标体重对应差', bmi > 24 ? `需减 ${round(w - target)} kg` : bmi < 18.5 ? `建议增 ${round(target - w)} kg` : '无需调整'],
        ['BMR 公式', 'Mifflin-St Jeor：男 10w+6.25h−5a+5，女 10w+6.25h−5a−161'],
      ] as [string, string][],
    }
  }, [height, weight, age, sex, activity])

  return (
    <ToolLayout title="健康指标计算" description="BMI、健康体重区间、基础代谢与每日消耗一次性算出">
      <Panel
        title="身体数据"
        action={
          <Segmented
            value={sex}
            onChange={setSex}
            options={[
              { value: 'male', label: '男' },
              { value: 'female', label: '女' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="身高（cm）" inline>
            <Input value={height} onChange={setHeight} type="number" ariaLabel="身高" />
          </Field>
          <Field label="体重（kg）" inline>
            <Input value={weight} onChange={setWeight} type="number" ariaLabel="体重" />
          </Field>
          <Field label="年龄" inline>
            <Input value={age} onChange={setAge} type="number" ariaLabel="年龄" />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Segmented
            value={activity}
            onChange={setActivity}
            options={ACTIVITY.map((item) => ({ value: item.value, label: item.label }))}
          />
        </div>
      </Panel>

      <Panel title="结果">
        {error ? (
          <p className="faint">{error}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {rows.map(([label, cell]) => (
                <tr key={label}>
                  <td style={{ width: 220 }}>{label}</td>
                  <td className="mono">{cell}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="faint" style={{ marginTop: 10 }}>
          数值仅供参考，BMI 不区分肌肉与脂肪，运动员与孕期人群不适用；健康问题请咨询医生。
        </p>
      </Panel>
    </ToolLayout>
  )
}
