import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

type Row = string[]

const MEN_TOPS: Row[] = [
  ['S', '165/84A', 'S', '34–36', '44–46', '88–92'],
  ['M', '170/88A', 'M', '38–40', '48–50', '92–96'],
  ['L', '175/92A', 'L', '42–44', '52–54', '96–100'],
  ['XL', '180/96A', 'XL', '46–48', '56–58', '100–104'],
  ['XXL', '185/100A', 'XXL', '50–52', '60–62', '104–108'],
  ['3XL', '190/104A', '3XL', '54–56', '64–66', '108–112'],
]

const WOMEN_TOPS: Row[] = [
  ['S', '155/80A', 'XS–S', '4–6', '34–36', '80–84'],
  ['M', '160/84A', 'S–M', '8–10', '38–40', '84–88'],
  ['L', '165/88A', 'M–L', '12–14', '42–44', '88–92'],
  ['XL', '170/92A', 'L–XL', '16–18', '46–48', '92–96'],
  ['XXL', '175/96A', 'XL', '20–22', '50–52', '96–100'],
]

const MEN_BOTTOMS: Row[] = [
  ['28', '165–170', '70–72', '2 尺 1'],
  ['29', '165–170', '72–74', '2 尺 2'],
  ['30', '170–175', '74–78', '2 尺 3'],
  ['31', '170–175', '78–80', '2 尺 4'],
  ['32', '175–180', '80–84', '2 尺 5'],
  ['33', '175–180', '84–86', '2 尺 6'],
  ['34', '180–185', '86–90', '2 尺 7'],
  ['36', '180–185', '90–94', '2 尺 8'],
]

const WOMEN_BOTTOMS: Row[] = [
  ['S（25–26）', '155–160', '60–64', '1 尺 9 – 2 尺'],
  ['M（27–28）', '160–165', '64–68', '2 尺 – 2 尺 1'],
  ['L（29–30）', '165–170', '68–72', '2 尺 2 – 2 尺 3'],
  ['XL（31–32）', '170–175', '72–76', '2 尺 4 – 2 尺 5'],
  ['XXL（33–34）', '175', '76–80', '2 尺 6'],
]

const MEN_SHOES: Row[] = [
  ['39', '24.5', '6.5', '6', '39'],
  ['40', '25.0', '7', '6.5', '40'],
  ['41', '25.5', '8', '7.5', '41'],
  ['42', '26.0', '8.5', '8', '42'],
  ['43', '26.5', '9.5', '9', '43'],
  ['44', '27.0', '10', '9.5', '44'],
  ['45', '27.5', '11', '10.5', '45'],
  ['46', '28.0', '12', '11.5', '46'],
]

const WOMEN_SHOES: Row[] = [
  ['35', '22.5', '5', '2.5', '35'],
  ['36', '23.0', '5.5', '3.5', '36'],
  ['37', '23.5', '6.5', '4', '37'],
  ['38', '24.0', '7.5', '5', '38'],
  ['39', '24.5', '8', '5.5', '39'],
  ['40', '25.0', '9', '6.5', '40'],
  ['41', '25.5', '9.5', '7', '41'],
]

export default function ClothingSizeTool() {
  const [tab, setTab] = useState<'men' | 'women' | 'shoes'>('men')
  const [height, setHeight] = useState('175')
  const [weight, setWeight] = useState('70')
  const [chest, setChest] = useState('96')

  const advice = useMemo(() => {
    const h = Number(height) / 100
    const w = Number(weight)
    const c = Number(chest)
    if (!h || !w || !c) return ''
    const bmi = w / (h * h)
    const list: string[] = []
    list.push(`BMI ${bmi.toFixed(1)}（${bmi < 18.5 ? '偏瘦' : bmi < 24 ? '正常' : bmi < 28 ? '超重' : '肥胖'}）`)
    if (bmi >= 28) list.push('体重偏大时优先看胸围 / 腰围选码，不要只看身高，通常需要大一码')
    if (bmi < 18.5) list.push('偏瘦体型同码容易偏松，可选小一码或选修身版型')
    if (c >= 108) list.push('胸围 ≥ 108cm，建议 XL 及以上，注意肩宽与袖长')
    else if (c >= 100) list.push('胸围 100–107cm，通常对应 XL')
    else if (c >= 96) list.push('胸围 96–99cm，通常对应 L')
    else if (c >= 92) list.push('胸围 92–95cm，通常对应 M')
    else list.push('胸围 < 92cm，通常对应 S 或 M')
    list.push('不同品牌版型差异可达一个码，买前务必看商品页的实测尺寸表')
    return list.join('\n')
  }, [height, weight, chest])

  return (
    <ToolLayout
      title="服装尺码对照"
      description="中国码、国际码、美码、欧码一张表打通，买海淘或代购时不用再猜"
    >
      <Panel title="类别">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'men', label: '男装' },
            { value: 'women', label: '女装' },
            { value: 'shoes', label: '鞋码' },
          ]}
        />
      </Panel>

      {tab === 'shoes' ? (
        <>
          <Panel title="男鞋对照">
            <table className="data-table">
              <thead>
                <tr>
                  <th>中国 / 欧码</th>
                  <th>脚长 (cm)</th>
                  <th>美码 US</th>
                  <th>英码 UK</th>
                  <th>欧码 EU</th>
                </tr>
              </thead>
              <tbody>
                {MEN_SHOES.map(row => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel title="女鞋对照">
            <table className="data-table">
              <thead>
                <tr>
                  <th>中国 / 欧码</th>
                  <th>脚长 (cm)</th>
                  <th>美码 US</th>
                  <th>英码 UK</th>
                  <th>欧码 EU</th>
                </tr>
              </thead>
              <tbody>
                {WOMEN_SHOES.map(row => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      ) : (
        <>
          <Panel title={`${tab === 'men' ? '男' : '女'}装上衣`}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>中国码</th>
                  <th>号型（身高/胸围）</th>
                  <th>国际码</th>
                  <th>美码 US</th>
                  <th>欧码 EU</th>
                  <th>胸围 (cm)</th>
                </tr>
              </thead>
              <tbody>
                {(tab === 'men' ? MEN_TOPS : WOMEN_TOPS).map(row => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel title={`${tab === 'men' ? '男' : '女'}装裤装`}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>尺码</th>
                  <th>身高 (cm)</th>
                  <th>腰围 (cm)</th>
                  <th>腰围（市尺）</th>
                </tr>
              </thead>
              <tbody>
                {(tab === 'men' ? MEN_BOTTOMS : WOMEN_BOTTOMS).map(row => (
                  <tr key={row[0]}>
                    {row.map((cell, index) => (
                      <td key={index}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
              牛仔裤标注的 28 / 30 / 32 是英寸腰围，1 英寸 ≈ 2.54cm；国内习惯说「2 尺 3」指市尺，1 市尺 ≈ 33.3cm。
            </div>
          </Panel>
        </>
      )}

      <Panel title="按身体数据给建议">
        <div className="grid2">
          <Field label="身高 (cm)">
            <Input value={height} onChange={setHeight} type="number" min={120} max={220} />
          </Field>
          <Field label="体重 (kg)">
            <Input value={weight} onChange={setWeight} type="number" min={30} max={200} />
          </Field>
        </div>
        <Field label="胸围 / 净胸围 (cm)" hint="贴身量最丰满处一圈">
          <Input value={chest} onChange={setChest} type="number" min={60} max={160} />
        </Field>
        {advice && (
          <div className="faint" style={{ fontSize: 13, lineHeight: 1.9, whiteSpace: 'pre-line', marginTop: 8 }}>
            {advice}
          </div>
        )}
      </Panel>

      <Panel title="量体提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>胸围量最丰满处，腰围量肚脐上方最细处，臀围量臀部最宽处，软尺贴合但不勒紧。</li>
          <li>号型里的 A 表示标准体型，B 偏胖、C 更胖、Y 偏瘦；同一个号型可能对应不同版型。</li>
          <li>海淘时美码通常比国内小一档，日系品牌偏小，欧码偏大，看实测数据最稳。</li>
          <li>针织、卫衣这类有弹性的面料可以按胸围选，衬衫与外套建议留 4–8cm 活动量。</li>
          <li>本表为通用参考，各品牌实际尺寸差异较大，下单前仍以商品页尺寸表为准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
