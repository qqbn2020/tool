import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const LENGTH_UNITS: { id: string; label: string; meters: number }[] = [
  { id: 'mm', label: '毫米', meters: 0.001 },
  { id: 'cm', label: '厘米', meters: 0.01 },
  { id: 'm', label: '米', meters: 1 },
  { id: 'km', label: '千米', meters: 1000 },
  { id: 'in', label: '英寸', meters: 0.0254 },
  { id: 'ft', label: '英尺', meters: 0.3048 },
]

const fmtLen = (meters: number) => {
  const abs = Math.abs(meters)
  if (abs >= 1000) return `${(meters / 1000).toFixed(3)} km`
  if (abs >= 1) return `${meters.toFixed(3)} m`
  if (abs >= 0.01) return `${(meters * 100).toFixed(3)} cm`
  return `${(meters * 1000).toFixed(3)} mm`
}

export default function MapScaleTool() {
  const [scaleRight, setScaleRight] = useState('100')
  const [value, setValue] = useState('5')
  const [unit, setUnit] = useState('cm')
  const [dir, setDir] = useState<'paper2real' | 'real2paper'>('paper2real')
  const toast = useToast()

  const ratio = Math.max(1, Number(scaleRight) || 1)
  const unitInfo = LENGTH_UNITS.find(u => u.id === unit) ?? LENGTH_UNITS[1]

  const result = useMemo(() => {
    const v = Number(value)
    if (!Number.isFinite(v) || v < 0) return null
    const meters = v * unitInfo.meters
    const real = dir === 'paper2real' ? meters * ratio : meters
    const paper = dir === 'paper2real' ? meters : meters / ratio
    return {
      paper,
      real,
      areaFactor: ratio * ratio,
      paperAreaCm2: paper * 100 * paper * 100,
      realAreaM2: real * real,
    }
  }, [value, unitInfo, dir, ratio])

  const table = useMemo(
    () =>
      [20, 50, 100, 200, 500, 1000].map(s => {
        const v = Number(value)
        const meters = Number.isFinite(v) ? v * unitInfo.meters : 0
        return { scale: s, paper: meters, real: dir === 'paper2real' ? meters * s : meters / s }
      }),
    [value, unitInfo, dir]
  )

  const text = useMemo(() => {
    if (!result) return '请输入有效的数值'
    const lines: string[] = []
    lines.push(`比例尺 1 : ${ratio}`)
    lines.push(`输入方向：${dir === 'paper2real' ? '图上 → 实际' : '实际 → 图上'}`)
    lines.push(`输入值：${value} ${unitInfo.label}`)
    lines.push('')
    lines.push(`图上距离：${fmtLen(result.paper)}`)
    lines.push(`实际距离：${fmtLen(result.real)}`)
    lines.push(`面积换算倍数：${result.areaFactor.toLocaleString()} 倍`)
    lines.push(`图上面积 ${result.paperAreaCm2.toFixed(2)} cm² 对应实际 ${result.realAreaM2.toFixed(4)} m²`)
    lines.push('')
    lines.push('常见比例尺对照（按当前输入值换算实际距离）：')
    for (const t of table) lines.push(`  1 : ${t.scale}\t图上 ${fmtLen(t.paper)}\t实际 ${fmtLen(t.real)}`)
    lines.push('')
    lines.push('小技巧：1:100 的图纸上 1 cm 就是实际 1 m；1:50 时 1 cm = 0.5 m，可直接心算。')
    return lines.join('\n')
  }, [result, ratio, dir, value, unitInfo, table])

  return (
    <ToolLayout title="图纸比例尺换算" description="图上距离与实际距离按比例尺互算，同时给出面积倍数与常见比例尺对照。">
      <Panel title="比例尺与方向">
        <div className="grid2">
          <Field label="比例尺 1 :" hint="只填右侧数字，如 100 表示 1:100">
            <Input value={scaleRight} onChange={setScaleRight} type="number" min={1} step={1} ariaLabel="比例尺" />
          </Field>
          <Field label="换算方向">
            <Segmented
              value={dir}
              onChange={v => setDir(v as 'paper2real' | 'real2paper')}
              options={[
                { value: 'paper2real', label: '图上 → 实际' },
                { value: 'real2paper', label: '实际 → 图上' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="数值">
        <div className="grid2">
          <Field label="长度">
            <Input value={value} onChange={setValue} type="number" ariaLabel="长度" />
          </Field>
          <Field label="单位">
            <Segmented
              value={unit}
              onChange={setUnit}
              options={LENGTH_UNITS.map(u => ({ value: u.id, label: u.label }))}
            />
          </Field>
        </div>
      </Panel>

      {result && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">图上 {fmtLen(result.paper)}</span>
            <span className="chip mono">实际 {fmtLen(result.real)}</span>
            <span className="chip mono">面积 × {result.areaFactor.toLocaleString()}</span>
          </div>
        </Panel>
      )}

      <Panel title="常见比例尺对照">
        <table className="data-table">
          <thead><tr><th>比例尺</th><th>图上距离</th><th>实际距离</th></tr></thead>
          <tbody>
            {table.map(t => (
              <tr key={t.scale}>
                <td className="mono">1 : {t.scale}</td>
                <td className="mono">{fmtLen(t.paper)}</td>
                <td className="mono">{fmtLen(t.real)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="文本结果"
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
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>比例尺是长度比，面积要按比例的平方换算，1:100 的图上面积放大 10000 倍才是实际面积。</li>
          <li>测绘图纸常用 1:500、1:1000；室内平面图常用 1:50、1:100；机械零件图常用 1:1、1:2、1:5。</li>
          <li>PDF 图纸打印时若被缩放，比例尺会失效，需按标注尺寸重新核对。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
