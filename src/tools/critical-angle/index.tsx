import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const media = [
  { value: '1.0003', label: '空气（1.0003）' },
  { value: '1.333', label: '水（1.333）' },
  { value: '1.473', label: '甘油（1.473）' },
  { value: '1.49', label: '玻璃（1.49，冕牌）' },
  { value: '1.52', label: '玻璃（1.52，普通）' },
  { value: '1.66', label: '火石玻璃（1.66）' },
  { value: '2.42', label: '钻石（2.42）' },
]

const deg = (r: number) => (r * 180) / Math.PI
const rad = (d: number) => (d * Math.PI) / 180

export default function CriticalAngleTool() {
  const [n1, setN1] = useState('1.49')
  const [n2, setN2] = useState('1.333')
  const [angle, setAngle] = useState('45')
  const toast = useToast()

  const result = useMemo(() => {
    const a = Number(n1)
    const b = Number(n2)
    const inc = Number(angle)
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return { ok: false as const, error: '折射率需为正数' }
    if (!Number.isFinite(inc) || inc < 0 || inc >= 90) return { ok: false as const, error: '入射角需在 0–89° 之间' }
    const crit = a > b ? deg(Math.asin(b / a)) : null
    const brewster = deg(Math.atan(b / a))
    const sinRefract = (a / b) * Math.sin(rad(inc))
    const totalReflect = sinRefract > 1
    const refract = totalReflect ? null : deg(Math.asin(sinRefract))
    return { ok: true as const, a, b, crit, brewster, inc, refract, totalReflect }
  }, [n1, n2, angle])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`介质 1 折射率 n₁ = ${result.a}，介质 2 n₂ = ${result.b}`)
    lines.push(result.crit === null ? '由光疏进入光密，不存在全反射临界角' : `临界角 θc = ${result.crit.toFixed(2)}°（超过即全反射）`)
    lines.push(`布儒斯特角 θB = ${result.brewster.toFixed(2)}°（反射光完全偏振）`)
    lines.push('')
    lines.push(`入射角 ${result.inc}° 时：`)
    if (result.totalReflect) lines.push('  发生全反射，无折射光')
    else {
      lines.push(`  折射角 ${(result.refract ?? 0).toFixed(2)}°`)
      lines.push(`  光线${result.a > result.b ? '远离' : '靠近'}法线偏折 ${Math.abs((result.refract ?? 0) - result.inc).toFixed(2)}°`)
    }
    lines.push('')
    lines.push(`该界面的相对折射率 n₂/n₁ = ${(result.b / result.a).toFixed(4)}`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="折射临界角计算"
      description="按两种介质的折射率算全反射临界角与布儒斯特角，并换算给定入射角下的折射角。"
    >
      <Panel title="介质">
        <div className="grid2">
          <Field label="介质 1（入射侧）">
            <Select value={n1} onChange={setN1} options={media} ariaLabel="介质1" />
          </Field>
          <Field label="介质 2（出射侧）">
            <Select value={n2} onChange={setN2} options={media} ariaLabel="介质2" />
          </Field>
          <Field label="自定义 n₁">
            <Input value={n1} onChange={setN1} type="number" step={0.001} ariaLabel="n1" />
          </Field>
          <Field label="自定义 n₂">
            <Input value={n2} onChange={setN2} type="number" step={0.001} ariaLabel="n2" />
          </Field>
          <Field label="入射角（°）">
            <Input value={angle} onChange={setAngle} type="number" min={0} max={89} step={0.1} ariaLabel="入射角" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.crit === null ? '无临界角' : `θc ${result.crit.toFixed(2)}°`}</span>
            <span className="chip mono">θB {result.brewster.toFixed(2)}°</span>
            <span className="chip mono">{result.totalReflect ? '全反射' : `折射角 ${(result.refract ?? 0).toFixed(2)}°`}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>临界角</td><td className="mono">{result.crit === null ? '不存在（n₁ < n₂）' : `${result.crit.toFixed(3)}°`}</td></tr>
              <tr><td>布儒斯特角</td><td className="mono">{result.brewster.toFixed(3)}°</td></tr>
              <tr><td>入射角</td><td className="mono">{result.inc.toFixed(2)}°</td></tr>
              <tr><td>折射角</td><td className="mono">{result.totalReflect ? '—（全反射）' : `${(result.refract ?? 0).toFixed(3)}°`}</td></tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本报告"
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
        <ResultBox value={text} rows={9} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>临界角公式：sin θc = n₂/n₁，仅在光由密介质射向疏介质（n₁ &gt; n₂）时存在。</li>
          <li>布儒斯特角：tan θB = n₂/n₁，此时反射光为完全偏振光，常用于激光与摄影消反光。</li>
          <li>光纤正是利用纤芯折射率略高于包层，使入射角超过临界角后光被全反射约束在纤芯内。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
