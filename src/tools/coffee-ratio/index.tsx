import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'

const METHODS: Array<[string, string, string]> = [
  ['手冲 V60', '1:15 ~ 1:16', '15'],
  ['爱乐压 AeroPress', '1:12 ~ 1:15', '13'],
  ['法压壶 French Press', '1:14 ~ 1:16', '15'],
  ['意式浓缩 Espresso', '1:2 ~ 1:2.5', '2'],
  ['冷萃 Cold Brew', '1:8 ~ 1:12', '9'],
  ['摩卡壶 Moka', '1:7 ~ 1:10', '8'],
  ['美式滴滤 Batch', '1:16 ~ 1:18', '17'],
]

export default function CoffeeRatioTool() {
  const [mode, setMode] = useState<'ratio' | 'water' | 'coffee'>('ratio')
  const [ratio, setRatio] = useState('15')
  const [coffee, setCoffee] = useState('15')
  const [water, setWater] = useState('225')
  const [tds, setTds] = useState('1.35')
  const [ice, setIce] = useState('0')

  const result = useMemo(() => {
    const r = Math.max(1, Number(ratio) || 15)
    let coffeeGrams = Number(coffee)
    let waterGrams = Number(water)
    if (mode === 'ratio') waterGrams = coffeeGrams * r
    if (mode === 'water') coffeeGrams = waterGrams / r
    if (mode === 'coffee') waterGrams = coffeeGrams * r
    if (!Number.isFinite(coffeeGrams) || !Number.isFinite(waterGrams) || coffeeGrams <= 0 || waterGrams <= 0) return null

    const tdsValue = Math.max(0, Math.min(3, Number(tds) || 1.35))
    const beverage = waterGrams - coffeeGrams * 2 // 咖啡粉约吸附 2 倍重量的水
    const dissolved = (beverage * tdsValue) / 100
    const extraction = coffeeGrams > 0 ? (dissolved / coffeeGrams) * 100 : 0
    const iceGrams = Math.max(0, Number(ice) || 0)
    const hotWater = waterGrams - iceGrams
    return {
      coffee: coffeeGrams,
      water: waterGrams,
      beverage,
      tds: tdsValue,
      extraction,
      ice: iceGrams,
      hotWater,
      ratio: waterGrams / coffeeGrams,
      cups: Math.min(6, beverage / 150),
    }
  }, [mode, ratio, coffee, water, tds, ice])

  const grade = useMemo(() => {
    if (!result) return ''
    if (result.extraction < 18) return '萃取不足：偏酸、单薄，可调细研磨或延长萃取时间'
    if (result.extraction > 22) return '萃取过度：偏苦、涩感明显，可调粗研磨或降低水温'
    return '萃取率在理想区间（18%–22%）'
  }, [result])

  return (
    <ToolLayout
      title="咖啡冲煮比例"
      description="粉水比换算与萃取率估算，手冲前先把克数和水温之外的参数算清楚"
    >
      <Panel title="计算方式">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'ratio', label: '按粉算水' },
            { value: 'water', label: '按水算粉' },
            { value: 'coffee', label: '固定粉与水' },
          ]}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          <Field label="粉水比（1:X）">
            <Input value={ratio} onChange={setRatio} type="number" min={1} step={0.5} />
          </Field>
          <Field label="咖啡粉（克）">
            <Input value={coffee} onChange={setCoffee} type="number" min={1} step={0.5} />
          </Field>
          <Field label="水（克 / 毫升）">
            <Input value={water} onChange={setWater} type="number" min={1} step={5} />
          </Field>
          <Field label="浓度 TDS（%）" hint="有折光仪时填实测值，一般 1.2–1.5">
            <Input value={tds} onChange={setTds} type="number" step={0.05} min={0} max={3} />
          </Field>
          <Field label="冰量（克，冰手冲用）">
            <Input value={ice} onChange={setIce} type="number" min={0} step={10} />
          </Field>
          <Field label="常用器具对照">
            <Select
              value={ratio}
              onChange={setRatio}
              grow
              options={METHODS.map(([name, range, value]) => ({ value, label: `${name} ${range}` }))}
            />
          </Field>
        </div>
      </Panel>

      {result ? (
        <>
          <Panel
            title="结果"
            action={<span className="chip">1:{result.ratio.toFixed(1)}</span>}
          >
            <table className="data-table">
              <tbody>
                <tr>
                  <th>咖啡粉</th>
                  <td className="mono" style={{ fontSize: 17 }}>{result.coffee.toFixed(1)} g</td>
                  <th>总水量</th>
                  <td className="mono" style={{ fontSize: 17 }}>{result.water.toFixed(0)} g</td>
                </tr>
                <tr>
                  <th>预计杯中咖啡液</th>
                  <td className="mono">{result.beverage.toFixed(0)} g</td>
                  <th>约合杯数</th>
                  <td className="mono">{result.cups.toFixed(1)} 杯（150ml）</td>
                </tr>
                <tr>
                  <th>浓度 TDS</th>
                  <td className="mono">{result.tds.toFixed(2)}%</td>
                  <th>估算萃取率</th>
                  <td className="mono" style={{ color: 'var(--accent)' }}>{result.extraction.toFixed(1)}%</td>
                </tr>
                {result.ice > 0 && (
                  <tr>
                    <th>冰块</th>
                    <td className="mono">{result.ice.toFixed(0)} g</td>
                    <th>应注入热水</th>
                    <td className="mono">{result.hotWater.toFixed(0)} g</td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 13, marginTop: 6 }}>{grade}</div>
          </Panel>

          <Panel title="完整结果">
            <ResultBox
              value={[
                `粉水比 1:${result.ratio.toFixed(2)}`,
                `咖啡粉 ${result.coffee.toFixed(1)} g + 水 ${result.water.toFixed(0)} g`,
                `按咖啡粉吸附约 2 倍重量的水估算，杯中可得约 ${result.beverage.toFixed(0)} g 咖啡液`,
                `TDS ${result.tds.toFixed(2)}% 时，萃取率 = 溶解物 ÷ 粉重 = ${result.extraction.toFixed(1)}%`,
                grade,
                result.ice > 0 ? `冰手冲：${result.ice.toFixed(0)} g 冰 + ${result.hotWater.toFixed(0)} g 热水` : '',
              ]
                .filter(Boolean)
                .join('\n')}
              rows={7}
            />
          </Panel>
        </>
      ) : (
        <Panel title="输入有误">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>粉与水都要大于 0</div>
        </Panel>
      )}

      <Panel title="器具比例参考">
        <table className="data-table">
          <thead>
            <tr>
              <th>器具</th>
              <th>常用粉水比</th>
              <th>口味倾向</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['手冲 V60', '1:15 ~ 1:16', '干净、层次分明'],
              ['爱乐压', '1:12 ~ 1:15', '醇厚、容错高'],
              ['法压壶', '1:14 ~ 1:16', '油脂多、口感厚'],
              ['意式浓缩', '1:2 ~ 1:2.5', '高浓度，需再兑水做美式'],
              ['冷萃', '1:8 ~ 1:12', '低酸、甜感强，需冷藏稀释'],
              ['摩卡壶', '1:7 ~ 1:10', '浓烈，接近浓缩'],
              ['美式滴滤', '1:16 ~ 1:18', '清淡，适合大杯量'],
            ].map(row => (
              <tr key={row[0]}>
                <td>{row[0]}</td>
                <td className="mono">{row[1]}</td>
                <td className="faint">{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>粉水比只决定「浓淡起点」，真正影响风味的是研磨度、水温、时间三者的配合。</li>
          <li>咖啡粉会吸附约 2 倍自身重量的水，所以 15g 粉 + 225g 水，杯中大约只剩 195g。</li>
          <li>萃取率公式：TDS × 咖啡液重量 ÷ 粉重。SCA 的黄金区间是 18%–22%。</li>
          <li>没有折光仪时，可用「1.35% 默认 TDS」粗估；实际会因豆子烘焙度浮动。</li>
          <li>冰手冲通常把总水量的 30%–40% 换成冰块，直接落在杯里降温锁香。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
