import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SYNODIC = 29.530588853
// 已知新月：2000-01-06 18:14 UTC
const EPOCH = Date.UTC(2000, 0, 6, 18, 14)

const phaseInfo = (phase: number): { name: string; emoji: string } => {
  const p = phase % 1
  if (p < 0.0338 || p > 0.9662) return { name: '新月（朔）', emoji: '🌑' }
  if (p < 0.2162) return { name: '娥眉月', emoji: '🌒' }
  if (p < 0.2838) return { name: '上弦月', emoji: '🌓' }
  if (p < 0.4662) return { name: '盈凸月', emoji: '🌔' }
  if (p < 0.5338) return { name: '满月（望）', emoji: '🌕' }
  if (p < 0.7162) return { name: '亏凸月', emoji: '🌖' }
  if (p < 0.7838) return { name: '下弦月', emoji: '🌗' }
  return { name: '残月', emoji: '🌘' }
}

const moonPath = (phase: number, r: number, cx: number, cy: number): string => {
  const p = ((phase % 1) + 1) % 1
  const rx = r * Math.cos(2 * Math.PI * p)
  const waxing = p < 0.5
  const top = `${cx},${cy - r}`
  const bottom = `${cx},${cy + r}`
  // 亮面所在侧的外弧
  const limb = waxing ? `A ${r} ${r} 0 0 1 ${bottom}` : `A ${r} ${r} 0 0 0 ${bottom}`
  // 明暗界线（椭圆弧），rx 为正表示亮面窄于半圆
  const sweep = waxing ? (rx >= 0 ? 1 : 0) : rx >= 0 ? 0 : 1
  const term = `A ${Math.abs(rx).toFixed(2)} ${r} 0 0 ${sweep} ${top}`
  return `M ${top} ${limb} ${term} Z`
}

interface MoonOut {
  error: string
  y: number
  mo: number
  d: number
  phase: number
  age: number
  illum: number
  info: { name: string; emoji: string }
  toNew: number
  toFull: number
}

const EMPTY_MOON: MoonOut = {
  error: '',
  y: 2000,
  mo: 1,
  d: 1,
  phase: 0,
  age: 0,
  illum: 0,
  info: { name: '新月（朔）', emoji: '🌑' },
  toNew: 0,
  toFull: 0,
}

export default function MoonPhaseTool() {
  const [date, setDate] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })
  const toast = useToast()

  const out = useMemo<MoonOut>(() => {
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!match) return { ...EMPTY_MOON, error: '日期格式如 2026-12-20' }
    const y = Number(match[1])
    const mo = Number(match[2])
    const d = Number(match[3])
    const time = Date.UTC(y, mo - 1, d, 12, 0)
    const days = (time - EPOCH) / 86400000
    const phase = ((days / SYNODIC) % 1 + 1) % 1
    const age = phase * SYNODIC
    const illum = (1 - Math.cos(2 * Math.PI * phase)) / 2
    const info = phaseInfo(phase)
    const toNew = SYNODIC - age
    const toFull = phase < 0.5 ? (0.5 - phase) * SYNODIC : (1.5 - phase) * SYNODIC
    return { error: '', y, mo, d, phase, age, illum, info, toNew, toFull }
  }, [date])

  const month = useMemo(() => {
    if (out.error) return []
    const first = Date.UTC(out.y, out.mo - 1, 1, 12)
    const days = new Date(Date.UTC(out.y, out.mo, 0)).getUTCDate()
    return Array.from({ length: days }, (_, i) => {
      const time = first + i * 86400000
      const phase = ((((time - EPOCH) / 86400000) / SYNODIC) % 1 + 1) % 1
      return { day: i + 1, phase, info: phaseInfo(phase) }
    })
  }, [out])

  return (
    <ToolLayout title="月相计算" description="简单天文用途够了：按平均朔望月推算月龄、照度与月相，误差约半天">
      <Panel title="日期">
        <div className="row" style={{ gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <Field label="日期" inline>
            <Input value={date} onChange={setDate} type="date" ariaLabel="日期" />
          </Field>
          <Button
            variant="ghost"
            onClick={() => {
              const now = new Date()
              setDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`)
            }}
          >
            今天
          </Button>
        </div>
        {out.error && <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>{out.error}</p>}
      </Panel>

      {!out.error && (
        <>
          <Panel title="当月月相">
            <div className="row" style={{ gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              <svg width="200" height="200" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="86" fill="#1e293b" />
                <path d={moonPath(out.phase, 86, 100, 100)} fill="#fde68a" />
                <circle cx="100" cy="100" r="86" fill="none" stroke="#475569" strokeWidth="1.5" />
              </svg>
              <div style={{ flex: 1, minWidth: 260 }}>
                <table className="data-table">
                  <tbody>
                    <tr>
                      <td style={{ width: 150 }}>月相</td>
                      <td>
                        <span style={{ fontSize: 18, marginRight: 8 }}>{out.info.emoji}</span>
                        {out.info.name}
                      </td>
                    </tr>
                    <tr>
                      <td>月龄</td>
                      <td className="mono">{out.age.toFixed(2)} 天（周期 29.53 天）</td>
                    </tr>
                    <tr>
                      <td>照度</td>
                      <td className="mono">{(out.illum * 100).toFixed(1)}%</td>
                    </tr>
                    <tr>
                      <td>倒计时</td>
                      <td className="mono">
                        {out.toNew < 0.5 ? '即将新月' : `距新月 ${out.toNew.toFixed(1)} 天`} ·
                        {out.toFull < 0.5 ? '就在满月附近' : ` 距满月 ${out.toFull.toFixed(1)} 天`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>

          <Panel
            title="本月日历"
            action={
              <Button
                variant="ghost"
                onClick={() =>
                  copyText(month.map((item) => `${out.mo}/${item.day} ${item.info.emoji} ${item.info.name}（照度 ${((1 - Math.cos(2 * Math.PI * item.phase)) / 2 * 100).toFixed(0)}%）`).join('\n')).then((ok) =>
                    toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'),
                  )
                }
              >
                复制
              </Button>
            }
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(74px, 1fr))', gap: 8 }}>
              {month.map((item) => {
                const illum = (1 - Math.cos(2 * Math.PI * item.phase)) / 2
                return (
                  <div
                    key={item.day}
                    style={{
                      padding: '8px 6px',
                      borderRadius: 10,
                      background: item.day === out.d ? 'color-mix(in srgb, var(--accent) 16%, var(--surface-2))' : 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{out.mo}/{item.day}</div>
                    <div style={{ fontSize: 17, lineHeight: 1.3 }}>{item.info.emoji}</div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{(illum * 100).toFixed(0)}%</div>
                  </div>
                )
              })}
            </div>
          </Panel>

          <Panel title="算法与误差">
            <ResultBox
              rows={6}
              value={`平均朔望月：29.530588853 天
新月基准：2000-01-06 18:14 UTC
月龄 = ((目标日期 − 基准) / 29.530588853 的小数部分) × 29.53
照度 = (1 − cos(2π × 相位)) / 2

真实月相受月球轨道偏心率影响，每个朔望月在 29.27–29.83 天之间波动，
本算法按平均值推算，误差通常 < 12 小时；查节气、农历日期请以天文年历为准。`}
            />
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
