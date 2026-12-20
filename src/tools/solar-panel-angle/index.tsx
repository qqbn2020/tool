import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Row { season: string; tilt: number; note: string }

const rows = (lat: number): Row[] => {
  const abs = Math.abs(lat)
  return [
    { season: '全年固定', tilt: Math.round(abs * 10) / 10, note: '发电量折中，最常用' },
    { season: '冬季（12–2 月）', tilt: Math.min(90, Math.round((abs + 15) * 10) / 10), note: '正午太阳低，抬高吸光' },
    { season: '夏季（6–8 月）', tilt: Math.max(0, Math.round((abs - 15) * 10) / 10), note: '太阳高，压低减少反射' },
    { season: '春/秋分', tilt: Math.round(abs * 10) / 10, note: '赤纬为 0，等于纬度' },
  ]
}

export default function SolarPanelTool() {
  const [lat, setLat] = useState('30.5928')
  const [hemi, setHemi] = useState<'north' | 'south'>('north')
  const [area, setArea] = useState('2')
  const toast = useToast()

  const result = useMemo(() => {
    const value = Number(lat)
    if (!Number.isFinite(value) || value < 0 || value > 90) return { ok: false as const, error: '纬度请填 0–90 的绝对值' }
    const signed = hemi === 'north' ? value : -value
    const abs = Math.abs(signed)
    const list = rows(abs)
    const azimuth = signed >= 0 ? '正南' : '正北'
    const irradiance = Math.cos((abs * Math.PI) / 180)
    const winterAlt = 90 - abs - 23.44
    const summerAlt = 90 - abs + 23.44
    return { ok: true as const, signed, list, azimuth, irradiance, winterAlt, summerAlt, area: Math.max(0, Number(area) || 0) }
  }, [lat, hemi, area])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`位置：${Math.abs(result.signed).toFixed(2)}°${result.signed >= 0 ? 'N' : 'S'}`)
    lines.push(`朝向：正${result.azimuth}`)
    lines.push(`正午太阳高度：冬至 ${result.winterAlt.toFixed(1)}° / 夏至 ${result.summerAlt.toFixed(1)}°`)
    lines.push('')
    lines.push('倾角建议：')
    for (const r of result.list) lines.push(`  ${r.season}：${r.tilt}°（${r.note}）`)
    if (result.area > 0) {
      const radT = (result.list[0].tilt * Math.PI) / 180
      const shadow = result.area / Math.cos(radT)
      lines.push('')
      lines.push(`组件面积 ${result.area} m²，按全年倾角铺设占用投影面积约 ${shadow.toFixed(2)} m²`)
    }
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="太阳能板倾角计算"
      description="按所在地纬度给出全年、冬季、夏季与春秋分的组件倾角建议，并提示朝向与正午太阳高度。"
    >
      <Panel title="安装位置">
        <div className="grid2">
          <Field label="纬度（绝对值）">
            <Input value={lat} onChange={setLat} type="number" min={0} max={90} step={0.01} ariaLabel="纬度" />
          </Field>
          <Field label="半球">
            <Segmented
              value={hemi}
              onChange={value => setHemi(value as 'north' | 'south')}
              options={[
                { value: 'north', label: '北半球' },
                { value: 'south', label: '南半球' },
              ]}
            />
          </Field>
          <Field label="组件面积 m²" hint="留空则不估算占位">
            <Input value={area} onChange={setArea} type="number" min={0} step={0.1} ariaLabel="组件面积" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="倾角建议">
          <table className="data-table">
            <thead>
              <tr><th>季节</th><th>倾角</th><th>说明</th></tr>
            </thead>
            <tbody>
              {result.list.map(r => (
                <tr key={r.season}>
                  <td>{r.season}</td>
                  <td className="mono">{r.tilt}°</td>
                  <td className="faint">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row" style={{ gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <span className="chip chip-ok">朝向 正{result.azimuth}</span>
            <span className="chip mono">冬至正午 {result.winterAlt.toFixed(1)}°</span>
            <span className="chip mono">夏至正午 {result.summerAlt.toFixed(1)}°</span>
          </div>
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
        <ResultBox value={text} rows={11} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>经验公式：全年 ≈ 纬度，冬季 ≈ 纬度 + 15°，夏季 ≈ 纬度 − 15°，接近 PVWatts 的简化建议。</li>
          <li>北半球朝正南、南半球朝正北；若受屋顶朝向限制，偏离 ±15° 内发电损失通常小于 5%。</li>
          <li>并网系统可再压低 5–10° 以减少积灰与积雪；离网系统冬季负载重时按冬季角度更划算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
