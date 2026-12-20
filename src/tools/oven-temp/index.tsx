import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'

const GAS: { mark: number; c: number }[] = [
  { mark: 1, c: 140 },
  { mark: 2, c: 150 },
  { mark: 3, c: 160 },
  { mark: 4, c: 180 },
  { mark: 5, c: 190 },
  { mark: 6, c: 200 },
  { mark: 7, c: 220 },
  { mark: 8, c: 230 },
  { mark: 9, c: 240 },
]

const BAKES = [
  { name: '曲奇、饼干', c: 170, fan: 150, note: '12–18 分钟，边缘上色即可' },
  { name: '戚风蛋糕', c: 150, fan: 130, note: '50–60 分钟，出炉倒扣放凉' },
  { name: '海绵蛋糕', c: 170, fan: 150, note: '25–30 分钟，牙签插入无面糊' },
  { name: '吐司面包', c: 180, fan: 160, note: '35–40 分钟，中心 95℃ 以上' },
  { name: '欧包', c: 230, fan: 210, note: '蒸汽烤 20 分钟，高温上色' },
  { name: '披萨', c: 250, fan: 230, note: '10–12 分钟，尽量预热到位' },
  { name: '烤鸡翅', c: 200, fan: 180, note: '20–25 分钟，中途翻面' },
  { name: '蛋挞', c: 210, fan: 190, note: '18–20 分钟，表面出现焦斑' },
  { name: '烤蔬菜', c: 200, fan: 180, note: '20–25 分钟，切块均匀' },
]

export default function OvenTempTool() {
  const [mode, setMode] = useState<'c' | 'f' | 'gas'>('c')
  const [value, setValue] = useState('180')

  const result = useMemo(() => {
    const raw = Number(value)
    if (!Number.isFinite(raw)) return null
    let celsius: number
    if (mode === 'c') celsius = raw
    else if (mode === 'f') celsius = ((raw - 32) * 5) / 9
    else {
      const hit = GAS.find(item => item.mark === Math.round(raw))
      if (!hit) return null
      celsius = hit.c
    }
    const fahrenheit = (celsius * 9) / 5 + 32
    const nearestGas = GAS.reduce((best, item) => (Math.abs(item.c - celsius) < Math.abs(best.c - celsius) ? item : best), GAS[0])
    const fan = celsius - 20
    const fanF = (fan * 9) / 5 + 32
    return { celsius, fahrenheit, gas: nearestGas.mark, fan, fanF }
  }, [mode, value])

  const report = useMemo(() => {
    if (!result) return mode === 'gas' ? '气标记请填 1–9' : '请输入温度'
    return [
      `摄氏：${result.celsius.toFixed(0)} °C`,
      `华氏：${result.fahrenheit.toFixed(0)} °F`,
      `气标记：Gas Mark ${result.gas}（约 ${GAS.find(item => item.mark === result.gas)?.c} °C）`,
      `风炉（热风）：${result.fan.toFixed(0)} °C / ${result.fanF.toFixed(0)} °F`,
      '风炉比上下火高 0–10℃ 才能等效，本工具按常见做法降低 20℃。',
    ].join('\n')
  }, [result, mode])

  const label = mode === 'c' ? '摄氏温度 (°C)' : mode === 'f' ? '华氏温度 (°F)' : '气标记 (1–9)'

  return (
    <ToolLayout
      title="烤箱温度换算"
      description="看英文食谱遇到 350°F、Gas Mark 4 直接换算出摄氏与风炉温度，不用猜"
    >
      <Panel title="输入">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'c', label: '摄氏 °C' },
            { value: 'f', label: '华氏 °F' },
            { value: 'gas', label: '气标记' },
          ]}
        />
        <div style={{ marginTop: 10 }}>
          <Field label={label} hint={mode === 'gas' ? '英式食谱里的 Gas Mark，1–9' : '常见烘焙区间 100–250 °C'}>
            <Input value={value} onChange={setValue} type="number" min={0} max={600} step={5} />
          </Field>
        </div>
      </Panel>

      {result && (
        <>
          <Panel title="换算结果">
            <table className="data-table">
              <tbody>
                <tr>
                  <th>摄氏</th>
                  <td className="mono">{result.celsius.toFixed(0)} °C</td>
                  <th>华氏</th>
                  <td className="mono">{result.fahrenheit.toFixed(0)} °F</td>
                </tr>
                <tr>
                  <th>气标记</th>
                  <td className="mono">Gas {result.gas}</td>
                  <th>风炉</th>
                  <td className="mono">
                    {result.fan.toFixed(0)} °C / {result.fanF.toFixed(0)} °F
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              风炉（热风循环）传热更强，通常比上下火低 15–20℃，本工具取 20℃。
            </div>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={6} />
          </Panel>
        </>
      )}

      <Panel title="气标记对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>Gas Mark</th>
              <th>摄氏 °C</th>
              <th>华氏 °F</th>
              <th>风炉 °C</th>
              <th>常见用途</th>
            </tr>
          </thead>
          <tbody>
            {GAS.map(item => {
              const use = item.c <= 150 ? '低温慢烤、蛋白霜' : item.c <= 180 ? '蛋糕、面包' : item.c <= 200 ? '饼干、烤鸡' : '披萨、欧包'
              return (
                <tr key={item.mark}>
                  <td>{item.mark}</td>
                  <td>{item.c}</td>
                  <td>{Math.round((item.c * 9) / 5 + 32)}</td>
                  <td>{item.c - 20}</td>
                  <td className="faint">{use}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>

      <Panel title="常见烘焙温度">
        <table className="data-table">
          <thead>
            <tr>
              <th>品类</th>
              <th>上下火</th>
              <th>风炉</th>
              <th>时间与要点</th>
            </tr>
          </thead>
          <tbody>
            {BAKES.map(item => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td className="mono">{item.c} °C</td>
                <td className="mono">{item.fan} °C</td>
                <td className="faint">{item.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>换算公式：°F = °C × 9/5 + 32；反向为 °C = (°F − 32) × 5/9。</li>
          <li>食谱写的「350°F」几乎都是上下火，若用风炉要降到 320°F 左右。</li>
          <li>家用烤箱温度普遍有 ±20℃ 偏差，建议放一个烤箱温度计，按实际温度校准而非面板数字。</li>
          <li>预热至少 10–15 分钟，尤其是需要高温的披萨与欧包。</li>
          <li>同一温度下，模具越厚、装得越满，需要的时间越长；熟度以中心温度或牙签测试为准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
