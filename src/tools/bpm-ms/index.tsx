import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const NOTES: { label: string; beats: number }[] = [
  { label: '全音符（1/1）', beats: 4 },
  { label: '附点二分（1/2·）', beats: 3 },
  { label: '二分音符（1/2）', beats: 2 },
  { label: '附点四分（1/4·）', beats: 1.5 },
  { label: '四分音符（1/4）', beats: 1 },
  { label: '四分三连音', beats: 2 / 3 },
  { label: '八分音符（1/8）', beats: 0.5 },
  { label: '八分三连音', beats: 1 / 3 },
  { label: '十六分（1/16）', beats: 0.25 },
  { label: '十六分三连音', beats: 1 / 6 },
  { label: '三十二分（1/32）', beats: 0.125 },
]

export default function BpmMsTool() {
  const [bpm, setBpm] = useState('120')

  const out = useMemo(() => {
    const value = Math.max(1, Number(bpm) || 120)
    const beatMs = 60000 / value
    const rows = NOTES.map((note) => ({ label: note.label, ms: beatMs * note.beats }))
    return {
      beatMs,
      rows,
      hz: value / 60,
      bar4ms: beatMs * 4,
      bar3ms: beatMs * 3,
      text: rows.map((row) => `${row.label.padEnd(16, ' ')} ${row.ms.toFixed(2)} ms`).join('\n'),
    }
  }, [bpm])

  return (
    <ToolLayout title="BPM 与延迟换算" description="120 BPM 下一拍正好 500 ms；附点八分与三连音的延迟最容易算错，这里直接给表">
      <Panel title="节拍">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="BPM" inline hint="每分钟拍数">
            <Input value={bpm} onChange={setBpm} type="number" min={1} max={400} step={1} ariaLabel="BPM" style={{ width: 120 }} />
          </Field>
          <div className="chip chip-ok mono">1 拍 = {out.beatMs.toFixed(2)} ms</div>
          <div className="chip mono">{out.hz.toFixed(3)} Hz（每秒拍数）</div>
        </div>
      </Panel>

      <Panel title="音符时值">
        <table className="data-table">
          <thead>
            <tr>
              <th>音符</th>
              <th style={{ width: 140 }}>时值（ms）</th>
              <th style={{ width: 140 }}>每秒次数</th>
            </tr>
          </thead>
          <tbody>
            {out.rows.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                <td className="mono">{row.ms.toFixed(2)}</td>
                <td className="mono faint">{(1000 / row.ms).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          4/4 小节 = {out.bar4ms.toFixed(1)} ms；3/4 小节 = {out.bar3ms.toFixed(1)} ms。做动效时把一拍当主节奏，其余动画时长取 1/2、1/4 拍即天然对齐。
        </p>
      </Panel>

      <Panel title="纯文本（贴进工程注释）">
        <ResultBox value={out.text} rows={12} />
      </Panel>
    </ToolLayout>
  )
}
