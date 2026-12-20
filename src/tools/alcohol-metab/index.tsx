import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

export default function AlcoholMetabTool() {
  const [sex, setSex] = useState('male')
  const [weight, setWeight] = useState('70')
  const [volume, setVolume] = useState('500')
  const [abv, setAbv] = useState('5')
  const [stomach, setStomach] = useState('empty')
  const [hours, setHours] = useState('1')

  const result = useMemo(() => {
    const bw = Number(weight)
    const vol = Number(volume)
    const percent = Number(abv)
    if (![bw, vol, percent].every(value => Number.isFinite(value) && value > 0)) return null
    const pure = vol * (percent / 100) * 0.789 // 纯酒精克数
    const r = sex === 'male' ? 0.68 : 0.55
    const absorption = stomach === 'empty' ? 0.9 : 0.8
    // Widmark：BAC(g/L) = 酒精克数 / (体重kg × r) × 吸收系数
    const peak = (pure / (bw * r)) * absorption
    const rate = 0.15 // 每小时下降 g/L
    const t = Number(hours)
    const safeHours = Number.isFinite(t) && t >= 0 ? t : 0
    const now = Math.max(0, peak - rate * safeHours)
    const toDriving = Math.max(0, (peak - 0.2) / rate)
    const toZero = peak / rate
    const percentDrunk = (pure / (bw * 1000)) * 100
    return { pure, peak, now, toDriving, toZero, percentDrunk, safeHours, rate }
  }, [sex, weight, volume, abv, stomach, hours])

  const level = useMemo(() => {
    if (!result) return null
    const value = result.now
    if (value <= 0) return { name: '已基本代谢', tone: 'ok', note: '估算值接近 0，但个体差异大，仍建议以实际状态为准' }
    if (value < 0.2) return { name: '低于酒驾标准（估算）', tone: 'ok', note: '中国标准 20mg/100ml 起算饮酒驾驶，估算值虽低但不应驾车' }
    if (value < 0.8) return { name: '达到饮酒驾驶标准', tone: 'warn', note: '20–80mg/100ml 属饮酒驾驶：暂扣驾照 6 个月并罚款，切勿开车' }
    return { name: '达到醉酒驾驶标准', tone: 'danger', note: '≥80mg/100ml 属醉驾，构成危险驾驶罪，务必找代驾或留宿' }
  }, [result])

  const report = useMemo(() => {
    if (!result) return '请填写体重、饮酒量与酒精度'
    return [
      `纯酒精：${result.pure.toFixed(1)} g`,
      `估算峰值血液酒精：${(result.peak * 100).toFixed(0)} mg/100ml（${result.peak.toFixed(3)} g/L）`,
      `饮酒后 ${result.safeHours} 小时：${(result.now * 100).toFixed(0)} mg/100ml`,
      `降至 20mg/100ml 以下约需：${result.toDriving.toFixed(1)} 小时`,
      `完全代谢约需：${result.toZero.toFixed(1)} 小时`,
      `体液酒精占比：${result.percentDrunk.toFixed(2)} g/kg`,
      '以上为 Widmark 公式估算，误差可达 ±30%，不能作为能否驾车的依据。',
    ].join('\n')
  }, [result])

  return (
    <ToolLayout
      title="酒精代谢估算"
      description="按 Widmark 公式估算血液酒精浓度与代谢时间，对照 20 / 80mg 的酒驾与醉驾线"
    >
      <Panel title="饮酒情况">
        <div className="grid2">
          <Field label="性别">
            <Select value={sex} onChange={setSex} options={[{ value: 'male', label: '男（r=0.68）' }, { value: 'female', label: '女（r=0.55）' }]} />
          </Field>
          <Field label="体重（kg）">
            <Input value={weight} onChange={setWeight} type="number" min={30} max={200} step={1} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="饮酒量（ml）" hint="一听啤酒 330，一瓶 500，一杯白酒约 50">
            <Input value={volume} onChange={setVolume} type="number" min={10} max={3000} step={10} />
          </Field>
          <Field label="酒精度（%vol）" hint="啤酒 3–5，红酒 12，白酒 42–53">
            <Input value={abv} onChange={setAbv} type="number" min={0.5} max={70} step={0.5} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="是否空腹">
            <Select
              value={stomach}
              onChange={setStomach}
              options={[
                { value: 'empty', label: '空腹（吸收更快）' },
                { value: 'full', label: '有进食' },
              ]}
            />
          </Field>
          <Field label="已过去（小时）">
            <Input value={hours} onChange={setHours} type="number" min={0} max={24} step={0.5} />
          </Field>
        </div>
      </Panel>

      {result && level && (
        <>
          <Panel title="当前估算" action={<span className={`chip ${level.tone === 'ok' ? 'chip-ok' : ''}`}>{level.name}</span>}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 40, fontWeight: 700 }}>{(result.now * 100).toFixed(0)}</span>
              <span className="faint">mg/100ml（血液酒精浓度）</span>
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>峰值</th>
                  <td className="mono">{(result.peak * 100).toFixed(0)} mg/100ml</td>
                  <th>纯酒精</th>
                  <td className="mono">{result.pure.toFixed(1)} g</td>
                </tr>
                <tr>
                  <th>降至 20 以下</th>
                  <td className="mono">约 {result.toDriving.toFixed(1)} 小时</td>
                  <th>完全代谢</th>
                  <td className="mono">约 {result.toZero.toFixed(1)} 小时</td>
                </tr>
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 13, marginTop: 8, lineHeight: 1.8 }}>{level.note}</div>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={8} />
          </Panel>
        </>
      )}

      <Panel title="酒驾判定标准（中国）">
        <table className="data-table">
          <thead>
            <tr>
              <th>血液酒精含量</th>
              <th>认定</th>
              <th>后果</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['< 20 mg/100ml', '不构成酒驾', '仍不建议驾车，反应已受影响'],
              ['20–80 mg/100ml', '饮酒驾驶', '暂扣驾照 6 个月，罚款 1000–2000 元'],
              ['≥ 80 mg/100ml', '醉酒驾驶', '吊销驾照、追究刑责，5 年内不得重新取得'],
            ].map(row => (
              <tr key={row[0]}>
                <td className="mono">{row[0]}</td>
                <td>{row[1]}</td>
                <td className="faint">{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>公式为 Widmark：BAC = 酒精克数 ÷（体重 × r），r 男 0.68、女 0.55，再乘以吸收系数。</li>
          <li>代谢速率按每小时 0.15 g/L 估算，实际受肝功能、基因、是否常饮酒影响，个体差异可达 ±30%。</li>
          <li>「睡一觉就好了」是常见误区：半斤白酒的峰值往往需要 15 小时以上才能完全代谢，次日清晨仍可能超标。</li>
          <li>咖啡、洗澡、运动都不能加速代谢，只有时间有效。</li>
          <li>本工具仅为科普估算，绝不作为能否驾车的依据。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
