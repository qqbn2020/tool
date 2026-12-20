import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'

interface Ingredient {
  name: string
  gramPerCup: number
}

const INGREDIENTS: Ingredient[] = [
  { name: '水 / 牛奶', gramPerCup: 240 },
  { name: '中筋面粉', gramPerCup: 125 },
  { name: '高筋面粉', gramPerCup: 127 },
  { name: '细砂糖', gramPerCup: 200 },
  { name: '糖粉', gramPerCup: 120 },
  { name: '黄油（融化）', gramPerCup: 227 },
  { name: '可可粉', gramPerCup: 85 },
  { name: '玉米淀粉', gramPerCup: 120 },
  { name: '蜂蜜', gramPerCup: 340 },
  { name: '盐', gramPerCup: 288 },
  { name: '燕麦片', gramPerCup: 90 },
  { name: '坚果碎', gramPerCup: 120 },
]

const VOLUMES: Array<{ name: string; ml: number }> = [
  { name: '1 杯 cup', ml: 240 },
  { name: '1 汤匙 tbsp', ml: 15 },
  { name: '1 茶匙 tsp', ml: 5 },
  { name: '1/2 杯', ml: 120 },
  { name: '1/4 杯', ml: 60 },
  { name: '1 液量盎司 fl oz', ml: 29.57 },
]

export default function CookingUnitTool() {
  const [ingredient, setIngredient] = useState('中筋面粉')
  const [cups, setCups] = useState('1')

  const picked = INGREDIENTS.find((item) => item.name === ingredient) ?? INGREDIENTS[0]
  const gramPerMl = picked.gramPerCup / 240

  const grams = useMemo(() => (Number(cups) || 0) * picked.gramPerCup, [cups, picked])

  const tempRows = [
    ['150', '300', '2（偏低）'],
    ['160', '320', '3（偏低）'],
    ['170', '340', '3'],
    ['180', '356', '4（常用）'],
    ['190', '374', '5'],
    ['200', '392', '6'],
    ['210', '410', '6–7'],
    ['220', '428', '7'],
    ['230', '446', '8'],
  ]

  return (
    <ToolLayout title="烘焙计量换算" description="国外食谱的 cup 到底多少克？同体积不同粉类能差一倍，按食材查表才准">
      <Panel title="换算">
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="食材" inline>
            <Select value={ingredient} onChange={setIngredient} options={INGREDIENTS.map((item) => ({ value: item.name, label: item.name }))} ariaLabel="食材" />
          </Field>
          <Field label="杯数（cup）" inline hint="可填 0.5、1.25">
            <Input value={cups} onChange={setCups} type="number" min={0} step={0.25} ariaLabel="杯数" />
          </Field>
          <Button variant="ghost" onClick={() => setCups('1')}>1 杯</Button>
          <Button variant="ghost" onClick={() => setCups('0.5')}>半杯</Button>
        </div>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 170 }}>重量</td>
              <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 16 }}>{grams.toFixed(0)} 克</td>
            </tr>
            <tr>
              <td>体积</td>
              <td className="mono">{(Number(cups) * 240 || 0).toFixed(0)} ml</td>
            </tr>
            <tr>
              <td>{picked.name} 密度</td>
              <td className="mono">{picked.gramPerCup} g / 杯（≈ {gramPerMl.toFixed(2)} g/ml）</td>
            </tr>
            <tr>
              <td>汤匙 / 茶匙</td>
              <td className="mono">{((Number(cups) || 0) * 16).toFixed(0)} 汤匙 / {((Number(cups) || 0) * 48).toFixed(0)} 茶匙</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="体积对照（按当前食材换算重量）">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 200 }}>体积</th>
              <th style={{ width: 110 }}>毫升</th>
              <th>重量（{picked.name}）</th>
            </tr>
          </thead>
          <tbody>
            {VOLUMES.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td className="mono">{item.ml} ml</td>
                <td className="mono">{(item.ml * gramPerMl).toFixed(1)} g</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="烤箱温度对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>摄氏</th>
              <th>华氏</th>
              <th>国内烤箱档位（参考）</th>
            </tr>
          </thead>
          <tbody>
            {tempRows.map(([c, f, gas]) => (
              <tr key={c}>
                <td className="mono">{c} ℃</td>
                <td className="mono">{f} ℉</td>
                <td>{gas}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ResultBox
          rows={3}
          value={`换算：℉ = ℃ × 9 / 5 + 32；℃ = (℉ − 32) × 5 / 9
体积：1 杯 = 240ml = 16 汤匙 = 48 茶匙；1 汤匙 = 3 茶匙 = 15ml
家用烤箱普遍偏高 10–20℃，第一次做建议先用温度计实测。`}
        />
      </Panel>
    </ToolLayout>
  )
}
