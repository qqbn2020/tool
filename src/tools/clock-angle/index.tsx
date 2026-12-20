import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface ClockOut {
  error: string
  hourAngle: number
  minuteAngle: number
  secondAngle: number
  small: number
  large: number
  gapDeg: number
  negative: number
  coincide: string[]
}

const EMPTY_CLOCK: ClockOut = {
  error: '',
  hourAngle: 0,
  minuteAngle: 0,
  secondAngle: 0,
  small: 0,
  large: 0,
  gapDeg: 0,
  negative: 0,
  coincide: [],
}

export default function ClockAngleTool() {
  const [time, setTime] = useState('03:30')
  const toast = useToast()

  const out = useMemo<ClockOut>(() => {
    const match = time.trim().match(/^(\d{1,2})[:：](\d{1,2})(?:[:：](\d{1,2}))?$/)
    if (!match) return { ...EMPTY_CLOCK, error: '格式如 03:30 或 15:45:20' }
    const h = Number(match[1])
    const m = Number(match[2])
    const s = Number(match[3] ?? 0)
    if (h > 23 || m > 59 || s > 59) return { ...EMPTY_CLOCK, error: '时分秒超出范围' }
    const hourAngle = ((h % 12) + m / 60 + s / 3600) * 30
    const minuteAngle = (m + s / 60) * 6
    const secondAngle = s * 6
    const diff = Math.abs(hourAngle - minuteAngle) % 360
    const between = diff > 180 ? 360 - diff : diff
    const negative = 360 - diff

    // 12 小时内时针与分针重合 11 次：30h = 5.5m → 第 i 次在 60i/11 分钟
    const coincide = Array.from({ length: 11 }, (_, i) => {
      const total = (60 * i) / 11
      const hh = Math.floor(total / 60)
      const mm = total % 60
      return `${String(hh).padStart(2, '0')}:${String(Math.floor(mm)).padStart(2, '0')}:${String(Math.round((mm % 1) * 60)).padStart(2, '0')}`
    })

    return {
      error: '',
      hourAngle,
      minuteAngle,
      secondAngle,
      small: between,
      large: 360 - between,
      gapDeg: diff,
      negative,
      coincide,
    }
  }, [time])
  const svg = useMemo(() => {
    if (out.error) return ''
    const cx = 110
    const cy = 110
    const hand = (angle: number, length: number, width: number, color: string) => {
      const rad = ((angle - 90) * Math.PI) / 180
      const x = cx + length * Math.cos(rad)
      const y = cy + length * Math.sin(rad)
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" />`
    }
    return `<svg width="220" height="220" viewBox="0 0 220 220">
  <circle cx="${cx}" cy="${cy}" r="100" fill="none" stroke="#475569" stroke-width="2" />
  ${Array.from({ length: 12 }, (_, i) => {
    const rad = ((i * 30 - 90) * Math.PI) / 180
    return `<circle cx="${(cx + 92 * Math.cos(rad)).toFixed(2)}" cy="${(cy + 92 * Math.sin(rad)).toFixed(2)}" r="${i % 3 === 0 ? 3.2 : 1.8}" fill="#94a3b8" />`
  }).join('\n  ')}
  ${hand(out.hourAngle, 52, 6, '#e2e8f0')}
  ${hand(out.minuteAngle, 78, 4, '#0ea5e9')}
  ${hand(out.secondAngle, 88, 1.5, '#ef4444')}
  <circle cx="${cx}" cy="${cy}" r="4" fill="#e2e8f0" />
</svg>`
  }, [out])

  return (
    <ToolLayout title="时钟夹角计算" description="面试常考题 + 挂钟实物：分针走一分时针也走 0.5°，不是整点才对得齐">
      <Panel title="时间">
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="时刻" inline hint="24 小时制，可带秒">
            <Input value={time} onChange={setTime} ariaLabel="时刻" style={{ width: 140 }} />
          </Field>
          <Button variant="ghost" onClick={() => setTime('03:30')}>3:30</Button>
          <Button variant="ghost" onClick={() => setTime('09:00')}>9:00</Button>
          <Button variant="ghost" onClick={() => setTime('12:00')}>12:00</Button>
          <Button variant="ghost" onClick={() => setTime('18:45:30')}>18:45:30</Button>
        </div>
        {out.error && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>{out.error}</p>}
      </Panel>

      {!out.error && (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
              <div dangerouslySetInnerHTML={{ __html: svg }} />
              <div style={{ flex: 1, minWidth: 260 }}>
                <table className="data-table">
                  <tbody>
                    <tr>
                      <td style={{ width: 150 }}>时针角度</td>
                      <td className="mono">{out.hourAngle.toFixed(2)}°（从 12 点顺时针）</td>
                    </tr>
                    <tr>
                      <td>分针角度</td>
                      <td className="mono">{out.minuteAngle.toFixed(2)}°</td>
                    </tr>
                    <tr>
                      <td>两针夹角（较小）</td>
                      <td className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>{out.small.toFixed(2)}°</td>
                    </tr>
                    <tr>
                      <td>另一侧夹角</td>
                      <td className="mono">{out.large.toFixed(2)}°</td>
                    </tr>
                    <tr>
                      <td>秒针角度</td>
                      <td className="mono">{out.secondAngle.toFixed(2)}°</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>

          <Panel
            title="计算过程"
            action={
              <Button
                variant="ghost"
                onClick={() =>
                  copyText(
                    `时针 = (时×30 + 分×0.5 + 秒×1/120)，分针 = 分×6 + 秒×0.1\n本时刻：${out.hourAngle.toFixed(2)}° 与 ${out.minuteAngle.toFixed(2)}°\n差值绝对值的补角：${out.small.toFixed(2)}°`,
                  ).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))
                }
              >
                复制
              </Button>
            }
          >
            <ResultBox
              rows={7}
              value={`时针每小时 30°、每分钟 0.5°、每秒钟 1/120°，所以：
  时针 = (时 mod 12) × 30 + 分 × 0.5 + 秒 / 120 ≈ ${out.hourAngle.toFixed(2)}°
  分针 = 分 × 6 + 秒 × 0.1 ≈ ${out.minuteAngle.toFixed(2)}°
  夹角 = min(|差|, 360 − |差|) ≈ ${out.small.toFixed(2)}°

同一小时内相邻两次重合（两针夹角 0）：
  ${out.coincide.join('、')}（每 65 分 27 秒重合一次）`}
            />
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
