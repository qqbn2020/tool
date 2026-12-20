import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'

const DOG_STATES: Array<[string, number]> = [
  ['幼犬 0–4 月', 3.0],
  ['幼犬 4 月–1 岁', 2.0],
  ['未绝育成犬', 1.8],
  ['绝育成犬', 1.6],
  ['老年犬（活动少）', 1.4],
  ['轻度减重', 1.2],
  ['减重期', 1.0],
  ['高运动量（工作犬）', 2.5],
  ['增重期', 2.0],
]

const CAT_STATES: Array<[string, number]> = [
  ['幼猫', 2.5],
  ['未绝育成猫', 1.4],
  ['绝育成猫', 1.2],
  ['老年猫', 1.1],
  ['减重期', 0.8],
  ['孕猫 / 哺乳期', 3.0],
]

export default function PetFoodTool() {
  const [species, setSpecies] = useState<'dog' | 'cat'>('dog')
  const [weight, setWeight] = useState('5')
  const [stateIndex, setStateIndex] = useState('3')
  const [kcal, setKcal] = useState('360')
  const [meals, setMeals] = useState('2')

  const states = species === 'dog' ? DOG_STATES : CAT_STATES

  const result = useMemo(() => {
    const kg = Math.max(0.3, Math.min(90, Number(weight) || 0))
    const index = Math.min(states.length - 1, Math.max(0, Number(stateIndex) || 0))
    const factor = states[index][1]
    const kcalPer100 = Math.max(100, Math.min(600, Number(kcal) || 0))
    const mealCount = Math.max(1, Math.min(6, Number(meals) || 1))
    const rer = 70 * Math.pow(kg, 0.75)
    const der = rer * factor
    const grams = (der / kcalPer100) * 100
    return {
      kg,
      label: states[index][0],
      factor,
      rer,
      der,
      grams,
      perMeal: grams / mealCount,
      mealCount,
      kcalPer100,
      water: kg * 50,
      idealWeek: grams * 7,
    }
  }, [weight, stateIndex, kcal, meals, states])

  const report = useMemo(
    () =>
      [
        `体重 ${result.kg} kg · ${result.label} · 系数 ${result.factor}`,
        `静息能量需求 RER = 70 × ${result.kg}^0.75 = ${result.rer.toFixed(0)} kcal/天`,
        `每日能量需求 DER = RER × ${result.factor} = ${result.der.toFixed(0)} kcal/天`,
        `按每 100 g 含 ${result.kcalPer100} kcal 计算：`,
        `  每日 ${result.grams.toFixed(0)} g，每餐（${result.mealCount} 餐）约 ${result.perMeal.toFixed(0)} g`,
        `  每周总用量约 ${result.idealWeek.toFixed(0)} g`,
        `建议每日饮水约 ${result.water.toFixed(0)} ml`,
        '',
        '这只是起始估算，实际按体况评分（BCS 4–5/9）每两周调整 10% 左右。',
      ].join('\n'),
    [result]
  )

  return (
    <ToolLayout
      title="宠物喂食量计算"
      description="体重换算出每日热量需求，再折算成猫粮狗粮的克数，避免凭感觉倒粮"
    >
      <Panel title="基本信息">
        <Field label="种类">
          <Segmented
            value={species}
            onChange={value => {
              setSpecies(value)
              setStateIndex(value === 'dog' ? '3' : '2')
            }}
            options={[
              { value: 'dog', label: '狗' },
              { value: 'cat', label: '猫' },
            ]}
          />
        </Field>
        <div className="grid2">
          <Field label="体重（kg）">
            <Input value={weight} onChange={setWeight} type="number" min={0.3} max={90} step={0.1} />
          </Field>
          <Field label="生理状态">
            <Select
              value={stateIndex}
              onChange={setStateIndex}
              options={states.map((item, index) => ({ value: String(index), label: `${item[0]}（×${item[1]}）` }))}
            />
          </Field>
          <Field label="食物热量（kcal / 100 g）" hint="看包装背面的代谢能，湿粮常见 80–120">
            <Input value={kcal} onChange={setKcal} type="number" min={100} max={600} step={5} />
          </Field>
          <Field label="每日餐数">
            <Input value={meals} onChange={setMeals} type="number" min={1} max={6} step={1} />
          </Field>
        </div>
      </Panel>

      <Panel title="计算结论" action={<span className="chip">每日 {result.der.toFixed(0)} kcal</span>}>
        <ResultBox value={report} rows={11} />
      </Panel>

      <Panel title="关键数字">
        <table className="data-table">
          <tbody>
            <tr>
              <th>RER 静息需求</th>
              <td className="mono">{result.rer.toFixed(0)} kcal</td>
              <th>DER 每日需求</th>
              <td className="mono">{result.der.toFixed(0)} kcal</td>
            </tr>
            <tr>
              <th>每日克数</th>
              <td className="mono">{result.grams.toFixed(0)} g</td>
              <th>每餐克数</th>
              <td className="mono">{result.perMeal.toFixed(0)} g</td>
            </tr>
            <tr>
              <th>每周用量</th>
              <td className="mono">{result.idealWeek.toFixed(0)} g</td>
              <th>建议饮水</th>
              <td className="mono">{result.water.toFixed(0)} ml</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>RER = 70 × 体重(kg)^0.75 是静息代谢基准，再乘状态系数得到 DER，这是兽医营养学的通行做法。</li>
          <li>系数只是起点：同体重下个体差异可达 20%，务必结合体况评分（摸得到肋骨但不硌手）微调。</li>
          <li>零食热量应控制在每日总热量的 10% 以内，算进去而不是额外加。</li>
          <li>湿粮含水量高，同样克数热量低很多，混喂要按热量分别折算。</li>
          <li>幼犬幼猫、孕期、患病动物的需求差异大，本工具结果不能替代兽医处方。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
