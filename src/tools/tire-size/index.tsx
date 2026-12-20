import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const parseTire = (text: string) => {
  const match = text.trim().replace(/\s/g, '').match(/^(\d{3})\/(\d{2,3})R(\d{2}(?:\.\d)?)(C)?$/i)
  if (!match) return null
  const width = Number(match[1])
  const aspect = Number(match[2])
  const rim = Number(match[3])
  const sidewall = (width * aspect) / 100
  const diameter = rim * 25.4 + sidewall * 2
  const circumference = Math.PI * diameter
  return { width, aspect, rim, sidewall, diameter, circumference, lt: Boolean(match[4]) }
}

const fmt = (value: number, digits = 1) => value.toFixed(digits)

export default function TireSizeTool() {
  const [spec, setSpec] = useState('225/45R17')
  const [alt, setAlt] = useState('235/40R18')

  const a = useMemo(() => parseTire(spec), [spec])
  const b = useMemo(() => parseTire(alt), [alt])

  const diff = useMemo(() => {
    if (!a || !b) return null
    const diameterDiff = b.diameter - a.diameter
    const percent = (diameterDiff / a.diameter) * 100
    // 速度表按原尺寸标定：实际速度 = 表显 × (新直径 / 旧直径)
    const speedAt100 = 100 * (b.diameter / a.diameter)
    return { diameterDiff, percent, speedAt100, ok: Math.abs(percent) <= 3 }
  }, [a, b])

  const upgradeIdeas = useMemo(() => {
    if (!a) return []
    const rim = a.rim + 1
    const list: string[] = []
    for (let width = a.width - 20; width <= a.width + 20; width += 10) {
      for (let aspect = a.aspect - 10; aspect <= a.aspect + 5; aspect += 5) {
        if (aspect <= 20 || aspect >= 80) continue
        const candidate = parseTire(`${width}/${aspect}R${rim}`)
        if (!candidate) continue
        const percent = ((candidate.diameter - a.diameter) / a.diameter) * 100
        if (Math.abs(percent) <= 1.5) list.push(`${width}/${aspect}R${rim}（直径 ${fmt(candidate.diameter)} mm，${percent >= 0 ? '+' : ''}${fmt(percent, 2)}%）`)
      }
    }
    return list
  }, [a])

  return (
    <ToolLayout title="轮胎规格换算" description="换轮胎前先算直径差：改大一圈时速表会偏慢，差超过 3% 还可能蹭轮眉">
      <Panel title="规格">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="原厂规格" inline hint="如 225/45R17">
            <Input value={spec} onChange={setSpec} ariaLabel="原厂规格" style={{ width: 160 }} />
          </Field>
          <Field label="目标规格" inline>
            <Input value={alt} onChange={setAlt} ariaLabel="目标规格" style={{ width: 160 }} />
          </Field>
        </div>
        {!a && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>原厂规格格式不对，示例 225/45R17</p>}
        {!b && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>目标规格格式不对</p>}
      </Panel>

      {a && (
        <Panel title={`原厂尺寸 · ${spec}`}>
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 170 }}>胎宽 / 扁平比</td>
                <td className="mono">{a.width} mm / {a.aspect}%</td>
              </tr>
              <tr>
                <td>胎侧高度</td>
                <td className="mono">{fmt(a.sidewall)} mm</td>
              </tr>
              <tr>
                <td>轮毂直径</td>
                <td className="mono">{a.rim} 英寸（{fmt(a.rim * 25.4, 0)} mm）</td>
              </tr>
              <tr>
                <td>外径 / 周长</td>
                <td className="mono">{fmt(a.diameter)} mm / {fmt(a.circumference)} mm</td>
              </tr>
              <tr>
                <td>每公里圈数</td>
                <td className="mono">{fmt(1000000 / a.circumference, 1)} 圈</td>
              </tr>
            </tbody>
          </table>
        </Panel>
      )}

      {a && b && diff && (
        <Panel title="与原厂对比">
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 170 }}>新外径</td>
                <td className="mono">{fmt(b.diameter)} mm（{diff.diameterDiff >= 0 ? '+' : ''}{fmt(diff.diameterDiff)} mm）</td>
              </tr>
              <tr>
                <td>直径变化率</td>
                <td className="mono" style={{ color: diff.ok ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                  {diff.percent >= 0 ? '+' : ''}{fmt(diff.percent, 2)}%（{diff.ok ? '在 ±3% 内，可用' : '超出 ±3%，不建议'}）
                </td>
              </tr>
              <tr>
                <td>表显 100 时实际</td>
                <td className="mono">{fmt(diff.speedAt100)} km/h</td>
              </tr>
              <tr>
                <td>里程表偏差</td>
                <td className="mono">每 1000 km 差 {fmt(1000 * (diff.percent / 100), 1)} km</td>
              </tr>
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            换大直径后轮速传感器每圈走得更远，表显速度与里程都会偏小；实际超速风险 + 保养周期提前。
          </p>
        </Panel>
      )}

      <Panel title="同直径的替代规格（+1 英寸轮毂）">
        {upgradeIdeas.length ? (
          <table className="data-table">
            <tbody>
              {upgradeIdeas.map((item) => (
                <tr key={item}>
                  <td className="mono">{item}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="faint" style={{ margin: 0 }}>没有接近的替代规格（直径差异 1.5% 内）</p>
        )}
        <ResultBox
          rows={6}
          value={`外径 = 轮毂 × 25.4 + 胎宽 × 扁平比 ÷ 100 × 2
例：${spec} → ${a ? `${fmt(a.diameter)} mm` : '—'}
周长 = π × 外径，速度修正 = 新外径 ÷ 旧外径

经验规则：
· 加宽 +10 mm 就把扁平比 −5，直径基本不变（如 225/45 → 235/40）
· 差 ±1% 内表显基本无感，±3% 以上 ABS / 里程 / 变速箱换挡逻辑都会受影响`}
        />
      </Panel>
    </ToolLayout>
  )
}
