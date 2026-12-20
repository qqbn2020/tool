import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

export default function GearRatioTool() {
  const [teeth1, setTeeth1] = useState('20')
  const [teeth2, setTeeth2] = useState('60')
  const [rpm1, setRpm1] = useState('1450')
  const [torque1, setTorque1] = useState('10')
  const [stages, setStages] = useState('1')
  const toast = useToast()

  const result = useMemo(() => {
    const z1 = Number(teeth1)
    const z2 = Number(teeth2)
    const n1 = Number(rpm1)
    const t1 = Number(torque1)
    const n = Math.max(1, Math.round(Number(stages) || 1))
    if (!Number.isFinite(z1) || !Number.isFinite(z2) || z1 <= 0 || z2 <= 0) return { ok: false as const, error: '齿数需为正整数' }
    if (!Number.isFinite(n1) || n1 < 0) return { ok: false as const, error: '输入转速需为非负数' }
    const ratio = z2 / z1
    const total = ratio ** n
    const rpm2 = n1 / total
    const torque2 = Number.isFinite(t1) ? t1 * total : 0
    return { ok: true as const, z1, z2, ratio, total, rpm2, torque2, stages: n, efficiency: 0.97 ** n }
  }, [teeth1, teeth2, rpm1, torque1, stages])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`单级齿数比：${result.z2} / ${result.z1} = ${result.ratio.toFixed(3)} : 1`)
    lines.push(`级数：${result.stages}，总传动比：${result.total.toFixed(3)} : 1`)
    lines.push(`输入 ${Number(rpm1)} rpm → 输出 ${result.rpm2.toFixed(2)} rpm`)
    lines.push(`输入扭矩 ${result.torque2 ? Number(torque1) : 0} N·m → 输出 ${result.torque2.toFixed(2)} N·m`)
    lines.push('')
    lines.push(`按每级 97% 效率，总效率约 ${(result.efficiency * 100).toFixed(1)}%`)
    lines.push(`输出功率约为输入的 ${(result.efficiency * 100).toFixed(1)}%`)
    lines.push(`减速比倒数（增速）：${(1 / result.total).toFixed(4)}`)
    return lines.join('\n')
  }, [result, rpm1, torque1])

  return (
    <ToolLayout
      title="齿轮传动比计算"
      description="按主动轮与从动轮齿数算传动比、输出转速与扭矩，支持多级串联与效率估算。"
    >
      <Panel title="齿轮参数">
        <div className="grid2">
          <Field label="主动轮齿数 z₁">
            <Input value={teeth1} onChange={setTeeth1} type="number" min={1} step={1} ariaLabel="主动轮齿数" />
          </Field>
          <Field label="从动轮齿数 z₂">
            <Input value={teeth2} onChange={setTeeth2} type="number" min={1} step={1} ariaLabel="从动轮齿数" />
          </Field>
          <Field label="输入转速（rpm）">
            <Input value={rpm1} onChange={setRpm1} type="number" min={0} ariaLabel="输入转速" />
          </Field>
          <Field label="输入扭矩（N·m）">
            <Input value={torque1} onChange={setTorque1} type="number" min={0} step={0.1} ariaLabel="输入扭矩" />
          </Field>
          <Field label="级数">
            <Input value={stages} onChange={setStages} type="number" min={1} step={1} ariaLabel="级数" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.total.toFixed(2)} : 1</span>
            <span className="chip mono">{result.rpm2.toFixed(1)} rpm</span>
            <span className="chip mono">{result.torque2.toFixed(2)} N·m</span>
            <span className="chip mono">效率 {(result.efficiency * 100).toFixed(0)}%</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>单级传动比</td><td className="mono">{result.ratio.toFixed(4)}</td></tr>
              <tr><td>总传动比</td><td className="mono">{result.total.toFixed(4)}</td></tr>
              <tr><td>输出转速</td><td className="mono">{result.rpm2.toFixed(2)} rpm</td></tr>
              <tr><td>输出扭矩</td><td className="mono">{result.torque2.toFixed(2)} N·m</td></tr>
              <tr><td>转向</td><td className="mono">外啮合反向 / 内啮合同向</td></tr>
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>传动比 i = z₂ / z₁，转速与传动比成反比，扭矩与传动比成正比（忽略损失）。</li>
          <li>多级串联时总传动比等于各级相乘，输出转速逐级下降。</li>
          <li>每级齿轮传动效率约 0.96–0.98，蜗轮蜗杆单级通常只有 0.5–0.8。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
