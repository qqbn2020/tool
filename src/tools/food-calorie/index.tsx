import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

interface Food {
  name: string
  kcal: number
  portion: string
  portionGram: number
  group: string
}

const FOODS: Food[] = [
  { name: '米饭（熟）', kcal: 116, portion: '一碗', portionGram: 200, group: '主食' },
  { name: '馒头', kcal: 223, portion: '一个', portionGram: 100, group: '主食' },
  { name: '面条（熟）', kcal: 109, portion: '一碗', portionGram: 250, group: '主食' },
  { name: '全麦面包', kcal: 246, portion: '两片', portionGram: 70, group: '主食' },
  { name: '燕麦片（干）', kcal: 377, portion: '一份', portionGram: 40, group: '主食' },
  { name: '红薯（蒸）', kcal: 86, portion: '一个', portionGram: 150, group: '主食' },
  { name: '玉米（煮）', kcal: 112, portion: '一根', portionGram: 200, group: '主食' },
  { name: '鸡蛋（煮）', kcal: 144, portion: '一个', portionGram: 50, group: '蛋白' },
  { name: '鸡胸肉（熟）', kcal: 133, portion: '一块', portionGram: 120, group: '蛋白' },
  { name: '鸡腿（带皮）', kcal: 181, portion: '一只', portionGram: 100, group: '蛋白' },
  { name: '猪里脊', kcal: 155, portion: '一份', portionGram: 100, group: '蛋白' },
  { name: '五花肉', kcal: 568, portion: '一份', portionGram: 100, group: '蛋白' },
  { name: '牛肉（瘦）', kcal: 106, portion: '一份', portionGram: 100, group: '蛋白' },
  { name: '三文鱼', kcal: 208, portion: '一块', portionGram: 100, group: '蛋白' },
  { name: '基围虾', kcal: 101, portion: '十只', portionGram: 100, group: '蛋白' },
  { name: '豆腐（北）', kcal: 116, portion: '一块', portionGram: 150, group: '蛋白' },
  { name: '牛奶（全脂）', kcal: 54, portion: '一杯', portionGram: 250, group: '乳饮' },
  { name: '酸奶（原味）', kcal: 72, portion: '一杯', portionGram: 200, group: '乳饮' },
  { name: '豆浆（无糖）', kcal: 31, portion: '一杯', portionGram: 250, group: '乳饮' },
  { name: '可乐', kcal: 43, portion: '一罐', portionGram: 330, group: '乳饮' },
  { name: '啤酒', kcal: 32, portion: '一罐', portionGram: 330, group: '乳饮' },
  { name: '西兰花', kcal: 36, portion: '一份', portionGram: 150, group: '蔬果' },
  { name: '生菜', kcal: 13, portion: '一份', portionGram: 100, group: '蔬果' },
  { name: '番茄', kcal: 15, portion: '一个', portionGram: 150, group: '蔬果' },
  { name: '黄瓜', kcal: 16, portion: '一根', portionGram: 200, group: '蔬果' },
  { name: '土豆', kcal: 81, portion: '一个', portionGram: 150, group: '蔬果' },
  { name: '苹果', kcal: 53, portion: '一个', portionGram: 200, group: '蔬果' },
  { name: '香蕉', kcal: 93, portion: '一根', portionGram: 120, group: '蔬果' },
  { name: '橙子', kcal: 48, portion: '一个', portionGram: 180, group: '蔬果' },
  { name: '西瓜', kcal: 31, portion: '一块', portionGram: 300, group: '蔬果' },
  { name: '葡萄', kcal: 45, portion: '一小串', portionGram: 150, group: '蔬果' },
  { name: '牛油果', kcal: 171, portion: '一个', portionGram: 150, group: '蔬果' },
  { name: '花生（炒）', kcal: 589, portion: '一小把', portionGram: 30, group: '零食' },
  { name: '核桃', kcal: 646, portion: '三颗', portionGram: 30, group: '零食' },
  { name: '薯片', kcal: 548, portion: '一小包', portionGram: 50, group: '零食' },
  { name: '巧克力', kcal: 586, portion: '两小块', portionGram: 20, group: '零食' },
  { name: '饼干（苏打）', kcal: 408, portion: '五片', portionGram: 30, group: '零食' },
  { name: '奶茶（全糖）', kcal: 78, portion: '一大杯', portionGram: 500, group: '零食' },
  { name: '油条', kcal: 388, portion: '一根', portionGram: 70, group: '熟食' },
  { name: '包子（肉馅）', kcal: 227, portion: '一个', portionGram: 100, group: '熟食' },
  { name: '饺子（猪肉）', kcal: 231, portion: '十个', portionGram: 200, group: '熟食' },
  { name: '炒面', kcal: 194, portion: '一份', portionGram: 300, group: '熟食' },
  { name: '汉堡', kcal: 250, portion: '一个', portionGram: 200, group: '熟食' },
  { name: '薯条', kcal: 312, portion: '中份', portionGram: 100, group: '熟食' },
  { name: '披萨', kcal: 266, portion: '一角', portionGram: 100, group: '熟食' },
  { name: '沙拉（无酱）', kcal: 45, portion: '一份', portionGram: 200, group: '熟食' },
]

export default function FoodCalorieTool() {
  const [name, setName] = useState('米饭（熟）')
  const [grams, setGrams] = useState('200')
  const [weight, setWeight] = useState('60')

  const food = FOODS.find(item => item.name === name) ?? FOODS[0]

  const result = useMemo(() => {
    const g = Number(grams)
    if (!Number.isFinite(g) || g <= 0) return null
    const kcal = (food.kcal * g) / 100
    const riceBowls = kcal / 232
    const bodyWeight = Number(weight) > 0 ? Number(weight) : 60
    // 慢跑约 1 kcal/kg/km，配速 8km/h
    const runMinutes = (kcal / bodyWeight / 8) * 60
    const equalPortion = g / food.portionGram
    return { kcal, riceBowls, runMinutes, equalPortion }
  }, [food, grams, weight])

  const groups = useMemo(() => {
    const map = new Map<string, Food[]>()
    for (const item of FOODS) {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    }
    return [...map.entries()]
  }, [])

  const report = useMemo(() => {
    if (!result) return ''
    return [
      `${food.name} ${grams} g`,
      `热量：${result.kcal.toFixed(0)} kcal`,
      `约等于 ${result.riceBowls.toFixed(1)} 碗米饭（每碗 200g / 232 kcal）`,
      `约需慢跑 ${Math.round(result.runMinutes)} 分钟（体重 ${weight} kg，8 km/h）`,
      `约等于 ${result.equalPortion.toFixed(1)} 份「${food.portion}」（${food.portionGram} g）`,
    ].join('\n')
  }, [food, grams, result, weight])

  return (
    <ToolLayout
      title="食物热量换算"
      description="46 种常见食物的热量表，按克数算出总热量，并折算成米饭碗数和慢跑时间"
    >
      <Panel title="选择食物">
        <div className="grid2">
          <Field label="食物">
            <Select
              value={name}
              onChange={setName}
              options={FOODS.map(item => ({ value: item.name, label: `${item.name} · ${item.kcal} kcal/100g` }))}
            />
          </Field>
          <Field label="重量（克）" hint={`一份「${food.portion}」约 ${food.portionGram} g`}>
            <Input value={grams} onChange={setGrams} type="number" min={1} max={5000} step={10} />
          </Field>
        </div>
        <Field label="体重（kg）" hint="用于估算消耗热量所需的运动时间">
          <Input value={weight} onChange={setWeight} type="number" min={20} max={200} step={1} />
        </Field>
      </Panel>

      {result && (
        <Panel title="换算结果" action={<span className="chip chip-ok">{result.kcal.toFixed(0)} kcal</span>}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
            <span style={{ fontSize: 40, fontWeight: 700 }}>{result.kcal.toFixed(0)}</span>
            <span className="faint">千卡</span>
          </div>
          <table className="data-table">
            <tbody>
              <tr>
                <th>相当于米饭</th>
                <td>{result.riceBowls.toFixed(1)} 碗（200g / 碗）</td>
                <th>慢跑消耗</th>
                <td>{Math.round(result.runMinutes)} 分钟</td>
              </tr>
              <tr>
                <th>相当于份量</th>
                <td colSpan={3}>
                  {result.equalPortion.toFixed(1)} 份「{food.portion}」（{food.portionGram} g）
                </td>
              </tr>
            </tbody>
          </table>
          <ResultBox value={report} rows={6} />
        </Panel>
      )}

      <Panel title="全部食物（每 100g）">
        {groups.map(([group, list]) => (
          <div key={group} style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>{group}</div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>食物</th>
                  <th>kcal</th>
                  <th>常见份量</th>
                  <th>份量热量</th>
                </tr>
              </thead>
              <tbody>
                {list.map(item => (
                  <tr
                    key={item.name}
                    onClick={() => setName(item.name)}
                    style={{ cursor: 'pointer', background: item.name === name ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : undefined }}
                  >
                    <td>{item.name}</td>
                    <td className="mono">{item.kcal}</td>
                    <td className="faint">
                      {item.portion} · {item.portionGram}g
                    </td>
                    <td className="mono">{Math.round((item.kcal * item.portionGram) / 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>数值为常见做法下的近似值，油炸、加糖、酱料会让热量明显上升，同一道菜差异可达 30%。</li>
          <li>成人每日推荐摄入约 1800–2200 kcal（女性）/ 2200–2600 kcal（男性），减脂通常在推荐值上减 300–500 kcal。</li>
          <li>慢跑消耗按约 1 kcal/kg/km 估算，体重越大同样距离消耗越多。</li>
          <li>点击表格任意一行可切换上方换算对象。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
