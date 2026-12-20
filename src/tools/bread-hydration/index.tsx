import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const round = (value: number, digits = 1) => Number(value.toFixed(digits))

const PRESETS: Array<{ label: string; hydration: number; salt: number; yeast: number; note: string }> = [
  { label: '贝果', hydration: 55, salt: 2, yeast: 1, note: '硬面团，揉到光滑即可' },
  { label: '吐司', hydration: 65, salt: 2, yeast: 1, note: '常规甜面包 / 吐司含水量' },
  { label: '法棍', hydration: 72, salt: 2, yeast: 0.5, note: '需要折叠与充分发酵' },
  { label: '恰巴塔', hydration: 80, salt: 2, yeast: 0.3, note: '高水量，靠折叠建立面筋' },
  { label: '披萨（那不勒斯）', hydration: 62, salt: 2.5, yeast: 0.2, note: '冷藏发酵 24 小时更香' },
  { label: '乡村酸种', hydration: 78, salt: 2, yeast: 0, note: '用天然酵种，酵母比例不适用' },
]

export default function BreadHydrationTool() {
  const [mode, setMode] = useState<'flour' | 'dough'>('flour')
  const [flour, setFlour] = useState('500')
  const [dough, setDough] = useState('900')
  const [hydration, setHydration] = useState('72')
  const [salt, setSalt] = useState('2')
  const [yeast, setYeast] = useState('1')
  const [starter, setStarter] = useState('0')

  const result = useMemo(() => {
    const hydrationRate = Math.max(0, Number(hydration) || 0)
    const saltRate = Math.max(0, Number(salt) || 0)
    const yeastRate = Math.max(0, Number(yeast) || 0)
    const starterGrams = Math.max(0, Number(starter) || 0)
    let flourGrams = Math.max(0, Number(flour) || 0)
    if (mode === 'dough') {
      const totalTarget = Math.max(0, Number(dough) || 0)
      const factor = 1 + hydrationRate / 100 + saltRate / 100 + yeastRate / 100 + starterGrams / 100
      flourGrams = totalTarget / factor
    }
    if (flourGrams <= 0) return null
    const water = (flourGrams * hydrationRate) / 100
    const saltGrams = (flourGrams * saltRate) / 100
    const yeastGrams = (flourGrams * yeastRate) / 100
    // 天然酵种按 1:1 粉水折算，会额外带入一半重量的粉与水
    const starterFlour = starterGrams / 2
    const starterWater = starterGrams / 2
    const totalFlour = flourGrams + starterFlour
    const totalWater = water + starterWater
    const total = totalFlour + totalWater + saltGrams + yeastGrams
    return {
      flourGrams,
      water,
      saltGrams,
      yeastGrams,
      starterGrams,
      totalFlour,
      totalWater,
      total,
      realHydration: totalFlour > 0 ? (totalWater / totalFlour) * 100 : 0,
      perLoaf: total / 2,
    }
  }, [mode, flour, dough, hydration, salt, yeast, starter])

  const rows = result
    ? [
        ['面粉', `${round(result.flourGrams)} g`],
        ['水', `${round(result.water)} g`],
        ['盐', `${round(result.saltGrams, 2)} g`],
        ['干酵母 / 鲜酵母', `${round(result.yeastGrams, 2)} g`],
        ['天然酵种（1:1）', `${round(result.starterGrams)} g`],
        ['总面粉（含酵种）', `${round(result.totalFlour)} g`],
        ['总水量（含酵种）', `${round(result.totalWater)} g`],
        ['实际含水量', `${round(result.realHydration)} %`],
        ['面团总重', `${round(result.total)} g`],
        ['分成两个', `每个 ${round(result.perLoaf)} g`],
      ]
    : []

  return (
    <ToolLayout description="按烘焙百分比算面团配方：面粉为 100%，含水量、盐与酵母按面粉比例折算；也能由目标面团总重反推各料重量。">
      <Panel title="计算方式">
        <Segmented
          value={mode}
          onChange={value => setMode(value as 'flour' | 'dough')}
          options={[
            { value: 'flour', label: '从面粉算' },
            { value: 'dough', label: '从面团总重算' },
          ]}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          {mode === 'flour' ? (
            <Field label="面粉重量 (g)">
              <Input value={flour} onChange={setFlour} type="number" min={1} step={10} />
            </Field>
          ) : (
            <Field label="目标面团总重 (g)" hint="已包含水、盐、酵母和酵种">
              <Input value={dough} onChange={setDough} type="number" min={1} step={10} />
            </Field>
          )}
          <Field label="含水量 (%)" hint="水重 ÷ 面粉重">
            <Input value={hydration} onChange={setHydration} type="number" min={40} max={110} step={1} />
          </Field>
          <Field label="盐 (%)">
            <Input value={salt} onChange={setSalt} type="number" min={0} max={5} step={0.1} />
          </Field>
          <Field label="酵母 (%)" hint="干酵母约 0.8–1.2，鲜酵母 ×3">
            <Input value={yeast} onChange={setYeast} type="number" min={0} max={5} step={0.1} />
          </Field>
          <Field label="天然酵种 (g)" hint="按 1:1 粉水计入总面粉与总水量，不用可填 0">
            <Input value={starter} onChange={setStarter} type="number" min={0} step={10} />
          </Field>
        </div>
      </Panel>

      <Panel title="配方">
        <table className="data-table">
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <td>{label}</td>
                <td className="mono" style={{ textAlign: 'right' }}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="常见含水量参考">
        <table className="data-table">
          <thead>
            <tr>
              <th>品类</th>
              <th>含水量</th>
              <th>盐</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {PRESETS.map(preset => (
              <tr key={preset.label}>
                <td>{preset.label}</td>
                <td className="mono">{preset.hydration}%</td>
                <td className="mono">{preset.salt}%</td>
                <td className="faint">{preset.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
