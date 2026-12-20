import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function StepDistanceTool() {
  const [height, setHeight] = useState('170')
  const [steps, setSteps] = useState('8000')
  const [weight, setWeight] = useState('65')
  const [pace, setPace] = useState<'walk' | 'brisk' | 'run'>('brisk')
  const [goal, setGoal] = useState('10000')
  const toast = useToast()

  const result = useMemo(() => {
    const h = Math.max(100, Number(height) || 170)
    const stride = h * 0.45 // 步幅约等于身高 0.45
    const count = Math.max(0, Number(steps) || 0)
    const km = (stride * count) / 100000
    const w = Math.max(30, Number(weight) || 65)
    // 步行 MET：慢走 2.8、快走 4.3、慢跑 7.0
    const met = pace === 'walk' ? 2.8 : pace === 'brisk' ? 4.3 : 7.0
    const hours = km / (pace === 'run' ? 8 : pace === 'brisk' ? 5.5 : 4)
    const kcal = met * w * hours
    const goalCount = Math.max(1, Number(goal) || 10000)
    return { stride, km, kcal, hours, percent: (count / goalCount) * 100, goalKm: (stride * goalCount) / 100000 }
  }, [height, steps, weight, pace, goal])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`身高 ${height} cm，估算步幅 ${result.stride.toFixed(1)} cm`)
    lines.push(`步数 ${steps} → 距离 ${result.km.toFixed(2)} km`)
    lines.push(`耗时约 ${(result.hours * 60).toFixed(0)} 分钟，消耗约 ${Math.round(result.kcal)} kcal`)
    lines.push(`今日目标完成 ${result.percent.toFixed(0)}%`)
    return lines.join('\n')
  }, [height, steps, result])

  return (
    <ToolLayout
      title="步数与距离换算"
      description="按身高估步幅（约 0.45 倍身高），把步数换成距离与消耗热量，并给出目标完成度。不同配速的 MET 值不同，跑步的消耗要按跑步算。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="身高（cm）">
            <Input value={height} onChange={setHeight} type="number" min={100} ariaLabel="身高" />
          </Field>
          <Field label="体重（kg）">
            <Input value={weight} onChange={setWeight} type="number" min={30} ariaLabel="体重" />
          </Field>
          <Field label="步数">
            <Input value={steps} onChange={setSteps} type="number" min={0} ariaLabel="步数" />
          </Field>
          <Field label="每日目标步数">
            <Input value={goal} onChange={setGoal} type="number" min={1} ariaLabel="目标步数" />
          </Field>
        </div>
        <Field label="活动强度">
          <Segmented
            value={pace}
            onChange={value => setPace(value as 'walk' | 'brisk' | 'run')}
            options={[
              { value: 'walk', label: '散步 4km/h' },
              { value: 'brisk', label: '快走 5.5km/h' },
              { value: 'run', label: '慢跑 8km/h' },
            ]}
          />
        </Field>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">步幅 {result.stride.toFixed(1)} cm</span>
          <span className="chip mono">{result.km.toFixed(2)} km</span>
          <span className="chip mono">{Math.round(result.kcal)} kcal</span>
          <span className="chip mono">{result.percent.toFixed(0)}% 目标</span>
        </div>
        <div style={{ marginTop: 14, height: 10, background: 'var(--surface-3)', borderRadius: 999, overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min(100, result.percent)}%`,
              height: '100%',
              background: result.percent >= 100 ? 'var(--success)' : 'var(--accent)',
              transition: 'width .2s',
            }}
          />
        </div>
        <div className="faint" style={{ marginTop: 8 }}>
          目标 {goal} 步 ≈ {result.goalKm.toFixed(2)} km
        </div>
      </Panel>

      <Panel
        title="文本"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={8} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>步幅经验值 0.41–0.45 倍身高，个子高、腿长者偏上限；手机健康 App 多用加速度计自行估计。</li>
          <li>热量用 MET × 体重 × 小时估算，属于粗略值，实际受步频、坡度与体能影响。</li>
          <li>一万步并不等于科学目标，WHO 建议每周 150 分钟中等强度活动。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
