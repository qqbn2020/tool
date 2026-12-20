import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'

const STAGES = [
  { range: '0–0.5 岁', name: '幼年期', note: '断奶、疫苗、社会化训练，饮食用幼宠粮' },
  { range: '0.5–2 岁', name: '少年期', note: '精力最旺，训练黄金期，注意控制体重' },
  { range: '2–7 岁', name: '成年期', note: '每年体检一次，口腔与体重管理' },
  { range: '7–10 岁', name: '初老期', note: '半年一次体检，关注肾脏与关节' },
  { range: '10 岁以上', name: '老年期', note: '老年粮、软垫、减少跳跃，定期查血' },
]

export default function PetAgeTool() {
  const [species, setSpecies] = useState('dog')
  const [size, setSize] = useState('medium')
  const [years, setYears] = useState('3')

  const result = useMemo(() => {
    const age = Number(years)
    if (!Number.isFinite(age) || age < 0) return null
    let human = 0
    if (species === 'dog') {
      const afterTwo = size === 'small' ? 4 : size === 'medium' ? 5 : 6
      if (age <= 1) human = 15 * age
      else if (age <= 2) human = 15 + 9 * (age - 1)
      else human = 24 + afterTwo * (age - 2)
    } else {
      if (age <= 1) human = 15 * age
      else if (age <= 2) human = 15 + 9 * (age - 1)
      else human = 24 + 4 * (age - 2)
    }
    const stage = age < 0.5 ? STAGES[0] : age < 2 ? STAGES[1] : age < 7 ? STAGES[2] : age < 10 ? STAGES[3] : STAGES[4]
    const humanRounded = Math.round(human * 10) / 10
    return { age, human: humanRounded, stage, monthNote: age < 1 ? `约 ${Math.round(age * 12)} 个月` : '' }
  }, [species, size, years])

  return (
    <ToolLayout
      title="猫狗年龄换算"
      description="别再乘 7 了：按前两年快速成熟、之后按体型递增的规律换算成人类年龄"
    >
      <Panel title="宠物信息">
        <div className="grid2">
          <Field label="种类">
            <Select
              value={species}
              onChange={setSpecies}
              options={[
                { value: 'dog', label: '狗' },
                { value: 'cat', label: '猫' },
              ]}
            />
          </Field>
          <Field label="年龄（岁）" hint="不满一岁可填小数，如 0.5">
            <Input value={years} onChange={setYears} type="number" min={0} max={30} step={0.5} />
          </Field>
        </div>
        {species === 'dog' && (
          <Field label="体型" hint="成年后体重：小型 <10kg，中型 10–25kg，大型 >25kg">
            <Select
              value={size}
              onChange={setSize}
              options={[
                { value: 'small', label: '小型犬（< 10kg）' },
                { value: 'medium', label: '中型犬（10–25kg）' },
                { value: 'large', label: '大型犬（> 25kg）' },
              ]}
            />
          </Field>
        )}
      </Panel>

      {result && (
        <>
          <Panel title="换算结果">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 10 }}>
              <span style={{ fontSize: 40, fontWeight: 700 }}>{result.human}</span>
              <span className="faint">岁（人类年龄）</span>
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>实际年龄</th>
                  <td>
                    {result.age} 岁{result.monthNote ? `（${result.monthNote}）` : ''}
                  </td>
                  <th>生命阶段</th>
                  <td>{result.stage.name}</td>
                </tr>
                <tr>
                  <th>养护重点</th>
                  <td colSpan={3}>{result.stage.note}</td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="生命阶段对照">
            <table className="data-table">
              <thead>
                <tr>
                  <th>年龄区间</th>
                  <th>阶段</th>
                  <th>养护重点</th>
                </tr>
              </thead>
              <tbody>
                {STAGES.map(item => (
                  <tr key={item.name} style={item.name === result.stage.name ? { background: 'color-mix(in srgb, var(--accent) 12%, transparent)' } : undefined}>
                    <td>{item.range}</td>
                    <td>{item.name}</td>
                    <td className="faint">{item.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}

      <Panel title="换算规则">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>「狗龄乘 7」是极粗略的说法。更接近实际的做法是：第 1 年约等于人类 15 岁，第 2 年再加 9 岁（约 24 岁）。</li>
          <li>2 岁之后每年增加的幅度与体型有关：小型犬每年约 4 岁，中型约 5 岁，大型约 6 岁，所以大狗老得更快。</li>
          <li>猫的成熟节奏与小型犬接近，2 岁后每年约增加 4 岁。</li>
          <li>品种差异很大，大型犬平均寿命 8–10 年，小型犬与猫常见 12–18 年，换算仅供参考。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
