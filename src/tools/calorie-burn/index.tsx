import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

interface Activity {
  name: string
  met: number
  note: string
}

const ACTIVITIES: Activity[] = [
  { name: '散步（4 km/h）', met: 3, note: '慢走、遛狗' },
  { name: '快走（6 km/h）', met: 4.3, note: '通勤步行、饭后快走' },
  { name: '爬楼梯', met: 8.8, note: '上楼为主，下楼约减半' },
  { name: '慢跑（8 km/h）', met: 8.3, note: '能说话但唱不了歌的强度' },
  { name: '跑步（10 km/h）', met: 9.8, note: '常见配速 6 分/公里' },
  { name: '骑行（休闲 16 km/h）', met: 6.8, note: '平路通勤' },
  { name: '骑行（竞速 25 km/h）', met: 10, note: '公路车持续踩踏' },
  { name: '游泳（自由泳慢速）', met: 6, note: '间歇游的实际消耗偏低' },
  { name: '跳绳（中速）', met: 11.8, note: '单位时间消耗最高的常见运动之一' },
  { name: '力量训练（器械）', met: 5, note: '组间休息会拉低平均值' },
  { name: 'HIIT / 波比跳', met: 10, note: '心率全程高位' },
  { name: '瑜伽（哈他）', met: 2.5, note: '拉伸为主，消耗接近静息' },
  { name: '羽毛球', met: 5.5, note: '双打实际强度低于单打' },
  { name: '篮球（半场）', met: 6.5, note: '全场对抗约 8.0' },
  { name: '足球（业余）', met: 7, note: '' },
  { name: '家务（拖地 / 打扫）', met: 3.3, note: '' },
  { name: '久坐办公', met: 1.3, note: '作为参照的基线' },
]

const RICE_KCAL = 116 // 一小碗米饭（约 100 g 熟重）

export default function CalorieBurnTool() {
  const [weight, setWeight] = useState('70')
  const [minutes, setMinutes] = useState('45')
  const [target, setTarget] = useState('300')

  const w = Number(weight)
  const min = Number(minutes)

  const rows = useMemo(() => {
    if (!(w > 0) || !(min > 0)) return []
    return ACTIVITIES.map((item) => {
      // kcal = MET × 3.5 × 体重(kg) ÷ 200 × 分钟
      const kcal = (item.met * 3.5 * w) / 200 * min
      return { ...item, kcal, rice: kcal / RICE_KCAL, need: (Number(target) || 0) > 0 ? ((Number(target) * 200) / (item.met * 3.5 * w)) : 0 }
    })
  }, [w, min, target])

  const sorted = useMemo(() => [...rows].sort((a, b) => b.kcal - a.kcal), [rows])
  const resting = useMemo(() => (1.3 * 3.5 * w) / 200 * min, [w, min])

  return (
    <ToolLayout
      title="运动消耗热量计算"
      description="热量 = MET × 3.5 × 体重 ÷ 200 × 分钟，纯按代谢当量算，不掺「感觉累了就算」的玄学"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="体重 (kg)">
            <Input value={weight} onChange={setWeight} type="number" min={20} max={250} />
          </Field>
          <Field label="运动时长 (分钟)">
            <Input value={minutes} onChange={setMinutes} type="number" min={1} max={600} />
          </Field>
        </div>
        <Field label="想消耗的热量 (kcal)" hint="用于倒推每种运动各需多少分钟">
          <Input value={target} onChange={setTarget} type="number" min={0} />
        </Field>
      </Panel>

      {rows.length === 0 ? (
        <Panel title="提示">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>体重与时长都要大于 0。</div>
        </Panel>
      ) : (
        <>
          <Panel title={`${min} 分钟能消耗多少`} action={<span className="chip">体重 {w} kg</span>}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>运动</th>
                  <th>MET</th>
                  <th>消耗 (kcal)</th>
                  <th>≈ 米饭</th>
                  <th>要消耗 {target} kcal 需</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr key={row.name}>
                    <td>
                      {row.name}
                      {row.note && (
                        <div className="faint" style={{ fontSize: 11, marginTop: 2 }}>{row.note}</div>
                      )}
                    </td>
                    <td className="mono">{row.met}</td>
                    <td className="mono">{Math.round(row.kcal)}</td>
                    <td className="mono faint">{row.rice < 0.1 ? '—' : `${row.rice.toFixed(1)} 碗`}</td>
                    <td className="mono">
                      {row.need > 0 ? `${Math.round(row.need)} 分钟` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.8 }}>
              同样 {min} 分钟静坐（MET 1.3）约消耗 {Math.round(resting)} kcal——运动表里的数字已含基础代谢，减脂时不必再额外扣一遍。
            </div>
          </Panel>

          <Panel title="怎么用这些数字">
            <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
              <li>减 1 kg 脂肪大约需要 7700 kcal 热量缺口，靠运动单独实现非常慢，饮食才是主力。</li>
              <li>MET 表是人群平均值：体重越准结果越准，肌肉量高的人实际消耗通常高于公式。</li>
              <li>跑步机显示的热量普遍偏高 10%–20%（含基础代谢、未计坡度误差），以公式或手表为准更稳。</li>
              <li>运动后食欲上升很容易把缺口吃回来，别把「消耗了 300 kcal」当成可以加一顿夜宵的许可。</li>
              <li>体重基数大、久未运动时从快走开始，关节压力远小于直接跑。</li>
            </ul>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
