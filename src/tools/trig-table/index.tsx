import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

const DEG = Math.PI / 180

const SPECIAL: Record<number, string> = {
  0: '0',
  30: 'π/6',
  45: 'π/4',
  60: 'π/3',
  90: 'π/2',
  120: '2π/3',
  135: '3π/4',
  150: '5π/6',
  180: 'π',
  210: '7π/6',
  225: '5π/4',
  240: '4π/3',
  270: '3π/2',
  300: '5π/3',
  315: '7π/4',
  330: '11π/6',
  360: '2π',
}

const tidy = (value: number): string => {
  if (!Number.isFinite(value)) return '不存在'
  const rounded = Number(value.toFixed(6))
  if (Math.abs(rounded) < 1e-9) return '0'
  return String(rounded)
}

export default function TrigTableTool() {
  const [step, setStep] = useState('15')
  const [from, setFrom] = useState('0')
  const [to, setTo] = useState('360')
  const toast = useToast()

  const { rows, error } = useMemo(() => {
    const s = Number(step)
    const start = Number(from)
    const end = Number(to)
    if (!(s > 0) || !Number.isFinite(start) || !Number.isFinite(end) || end < start) {
      return { rows: [] as { deg: number; rad: string; sin: string; cos: string; tan: string; note: string }[], error: '步长需大于 0，结束角需不小于起始角' }
    }
    if ((end - start) / s > 721) return { rows: [], error: '生成行数过多，请增大步长或缩小范围' }
    const list: { deg: number; rad: string; sin: string; cos: string; tan: string; note: string }[] = []
    for (let deg = start; deg <= end + 1e-9; deg += s) {
      const angle = deg * DEG
      const cosine = Math.cos(angle)
      list.push({
        deg: Number(deg.toFixed(6)),
        rad: SPECIAL[deg] ?? (deg * Math.PI / 180).toFixed(5),
        sin: tidy(Math.sin(angle)),
        cos: tidy(cosine),
        tan: Math.abs(cosine) < 1e-12 ? '不存在' : tidy(Math.tan(angle)),
        note: SPECIAL[deg] ? '特殊角' : '',
      })
    }
    return { rows: list, error: '' }
  }, [step, from, to])

  const csv = useMemo(
    () => `角度,弧度,sin,cos,tan\n${rows.map((r) => `${r.deg},${r.rad},${r.sin},${r.cos},${r.tan}`).join('\n')}`,
    [rows],
  )

  return (
    <ToolLayout title="三角函数表" description="按步长生成正余弦正切对照表，特殊角标注 π 形式弧度">
      <Panel
        title="范围"
        action={
          <Button
            variant="ghost"
            disabled={!rows.length}
            onClick={async () => {
              if (await copyText(csv)) toast('已复制 CSV', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制 CSV
          </Button>
        }
      >
        <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
          <Segmented
            value={step}
            onChange={setStep}
            options={[
              { value: '1', label: '1°' },
              { value: '5', label: '5°' },
              { value: '15', label: '15°' },
              { value: '30', label: '30°' },
              { value: '45', label: '45°' },
            ]}
          />
          <Field label="起始角" inline>
            <Input value={from} onChange={setFrom} type="number" ariaLabel="起始角" />
          </Field>
          <Field label="结束角" inline>
            <Input value={to} onChange={setTo} type="number" ariaLabel="结束角" />
          </Field>
        </div>
        {error && <p className="faint" style={{ marginTop: 10 }}>{error}</p>}
      </Panel>

      <Panel title={`对照表（${rows.length} 行）`}>
        <div style={{ maxHeight: 720, overflow: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>角度</th>
                <th>弧度</th>
                <th>sin</th>
                <th>cos</th>
                <th>tan</th>
                <th>标注</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.deg}>
                  <td className="mono">{row.deg}°</td>
                  <td className="mono">{row.rad}</td>
                  <td className="mono">{row.sin}</td>
                  <td className="mono">{row.cos}</td>
                  <td className="mono">{row.tan}</td>
                  <td className="faint">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </ToolLayout>
  )
}
