import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'

interface Row {
  eu: number
  cm: number
  usM?: number
  usW?: number
  uk: number
}

const TABLE: Row[] = [
  { eu: 35, cm: 22.5, usW: 5, uk: 2.5 },
  { eu: 36, cm: 23, usW: 5.5, uk: 3.5 },
  { eu: 37, cm: 23.5, usW: 6.5, uk: 4.5 },
  { eu: 38, cm: 24, usW: 7.5, uk: 5.5 },
  { eu: 39, cm: 24.5, usW: 8, uk: 6 },
  { eu: 40, cm: 25, usW: 9, usM: 7, uk: 6.5 },
  { eu: 41, cm: 25.5, usW: 9.5, usM: 8, uk: 7.5 },
  { eu: 42, cm: 26, usW: 10.5, usM: 8.5, uk: 8 },
  { eu: 43, cm: 26.5, usM: 9.5, uk: 9 },
  { eu: 44, cm: 27, usM: 10, uk: 9.5 },
  { eu: 45, cm: 27.5, usM: 11, uk: 10.5 },
  { eu: 46, cm: 28, usM: 11.5, uk: 11 },
]

export default function ShoeSizeTool() {
  const [foot, setFoot] = useState('255')
  const [gender, setGender] = useState<'men' | 'women'>('men')

  const rows = useMemo(() => TABLE.filter((row) => (gender === 'men' ? row.usM !== undefined : row.usW !== undefined)), [gender])

  const nearest = useMemo(() => {
    const mm = Number(foot) || 0
    if (mm <= 0) return null
    let best = rows[0]
    for (const row of rows) {
      if (Math.abs(row.cm * 10 - mm) < Math.abs(best.cm * 10 - mm)) best = row
    }
    return best
  }, [foot, rows])

  return (
    <ToolLayout title="鞋码换算" description="实测脚长（毫米）比记「我穿 42」可靠，各国尺码对不上时以脚长为准">
      <Panel
        title="你的脚长"
        action={
          <Segmented
            value={gender}
            onChange={(value) => setGender(value as 'men' | 'women')}
            options={[
              { value: 'men', label: '男款' },
              { value: 'women', label: '女款' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="脚长（毫米）" inline hint="脚后跟到最长脚趾，站立测量">
            <Input value={foot} onChange={setFoot} type="number" min={150} max={320} step={5} ariaLabel="脚长" />
          </Field>
          <Button variant="ghost" onClick={() => setFoot('255')}>255mm</Button>
          <Button variant="ghost" onClick={() => setFoot('230')}>230mm</Button>
          <Button variant="ghost" onClick={() => setFoot('275')}>275mm</Button>
        </div>
      </Panel>

      {nearest && (
        <Panel title="推荐尺码">
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 190 }}>脚长</td>
                <td className="mono">{Number(foot)} mm（{TABLE.find((row) => row.eu === nearest.eu)?.cm} cm 对应）</td>
              </tr>
              <tr>
                <td>欧码 / 中国码</td>
                <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 16 }}>{nearest.eu}</td>
              </tr>
              <tr>
                <td>{gender === 'men' ? '美码（男）' : '美码（女）'}</td>
                <td className="mono" style={{ fontWeight: 600 }}>{gender === 'men' ? nearest.usM : nearest.usW}</td>
              </tr>
              <tr>
                <td>英码</td>
                <td className="mono">{nearest.uk}</td>
              </tr>
              <tr>
                <td>日码（厘米）</td>
                <td className="mono">{nearest.cm}</td>
              </tr>
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
            宽脚建议加半码；跑鞋通常留 5–10mm（约 0.5 码）给脚趾冲刺空间，皮鞋按净脚长选。
            各品牌楦型差异比尺码表更大，同一尺码不同品牌能差半码以上。
          </p>
        </Panel>
      )}

      <Panel title={`完整对照表（${gender === 'men' ? '男款' : '女款'}）`}>
        <table className="data-table">
          <thead>
            <tr>
              <th>欧码 / 中国码</th>
              <th>脚长（cm）</th>
              <th>{gender === 'men' ? '美码' : '美码（女）'}</th>
              <th>英码</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.eu} style={{ background: nearest?.eu === row.eu ? 'color-mix(in srgb, var(--accent) 10%, var(--surface))' : undefined }}>
                <td className="mono">{row.eu}</td>
                <td className="mono">{row.cm}</td>
                <td className="mono">{gender === 'men' ? row.usM : row.usW}</td>
                <td className="mono">{row.uk}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="怎么量">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9 }}>
          傍晚量（脚会略微肿胀），穿平时搭配的袜子，脚跟贴墙、脚趾自然伸展，标出最长脚趾位置后量距离。
          两只脚都量，取较大那只；脚长两侧差异 3–5mm 属正常。儿童每季度重测一次。
        </p>
      </Panel>
    </ToolLayout>
  )
}
