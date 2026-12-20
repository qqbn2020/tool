import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'

const PRESETS = [43, 50, 55, 65, 75, 85, 98, 110, 130]

function nearestPreset(inch: number) {
  let best = PRESETS[0]
  for (const preset of PRESETS) {
    if (Math.abs(preset - inch) < Math.abs(best - inch)) best = preset
  }
  return best
}

// 按视场角半角与视距反推屏幕对角线（英寸）
function sizeFor(meters: number, halfFovDeg: number) {
  const width = 2 * meters * Math.tan((halfFovDeg * Math.PI) / 180)
  const diagonal = width * Math.sqrt(1 + (9 / 16) * (9 / 16))
  return nearestPreset((diagonal * 39.37))
}

export default function TvDistanceTool() {
  const [inch, setInch] = useState('65')
  const [resolution, setResolution] = useState('4k')
  const [room, setRoom] = useState('3')

  const result = useMemo(() => {
    const diagonalInch = Number(inch)
    if (!Number.isFinite(diagonalInch) || diagonalInch <= 0) return null
    const diagonalM = (diagonalInch * 2.54) / 100
    const m = 16 / 9
    const h = diagonalM / Math.sqrt(1 + m * m)
    const w = m * h
    // 视场角按屏幕宽度计算：沉浸 40°、舒适 30°
    const immersive = w / 2 / Math.tan((20 * Math.PI) / 180)
    const comfortable = w / 2 / Math.tan((15 * Math.PI) / 180)
    const pixels = resolution === '1080p' ? 1920 : resolution === '4k' ? 3840 : 7680
    // 像素角小于 1 角分后肉眼无法分辨
    const pixelLimit = w / pixels / ((1 / 60) * (Math.PI / 180))
    return {
      diagonalCm: diagonalM * 100,
      wcm: w * 100,
      hcm: h * 100,
      immersive,
      comfortable,
      pixelLimit,
      ppi: pixels / (w * 39.37),
    }
  }, [inch, resolution])

  const verdict = useMemo(() => {
    if (!result) return null
    const roomM = Number(room)
    if (!Number.isFinite(roomM) || roomM <= 0) return { text: '填入客厅视距可判断合不合适', ok: null as boolean | null }
    if (roomM < result.comfortable * 0.85) return { text: `舒适距离约 ${result.comfortable.toFixed(1)} m，你的 ${roomM} m 偏近：屏幕显得很大，看久了容易累`, ok: false }
    if (roomM > result.comfortable * 1.45) return { text: `舒适距离约 ${result.comfortable.toFixed(1)} m，你的 ${roomM} m 偏远：这个尺寸会显小，建议往上选一档`, ok: false }
    return { text: `舒适距离约 ${result.comfortable.toFixed(1)} m，与你的 ${roomM} m 视距匹配，这个尺寸刚好`, ok: true }
  }, [result, room])

  return (
    <ToolLayout
      title="电视尺寸与观看距离"
      description="输入英寸与分辨率，算出屏幕实际宽高、沉浸距离与舒适距离，再按客厅视距判断合不合适"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="屏幕尺寸（英寸）" hint="对角线长度，55 / 65 / 75 最常见">
            <Input value={inch} onChange={setInch} type="number" min={10} max={200} step={1} />
          </Field>
          <Field label="分辨率">
            <Select
              value={resolution}
              onChange={setResolution}
              options={[
                { value: '1080p', label: '1080p (1920×1080)' },
                { value: '4k', label: '4K (3840×2160)' },
                { value: '8k', label: '8K (7680×4320)' },
              ]}
            />
          </Field>
        </div>
        <Field label="客厅实际视距（米）" hint="沙发到屏幕的直线距离，不确定可留空">
          <Input value={room} onChange={setRoom} type="number" min={0} max={15} step={0.1} />
        </Field>
      </Panel>

      {result && (
        <>
          <Panel title="屏幕尺寸">
            <table className="data-table">
              <tbody>
                <tr>
                  <th>对角线</th>
                  <td>{result.diagonalCm.toFixed(1)} cm</td>
                  <th>宽 × 高</th>
                  <td>
                    {result.wcm.toFixed(1)} × {result.hcm.toFixed(1)} cm
                  </td>
                </tr>
                <tr>
                  <th>像素密度</th>
                  <td>{result.ppi.toFixed(0)} PPI</td>
                  <th>看不出像素的距离</th>
                  <td>≥ {result.pixelLimit.toFixed(2)} m</td>
                </tr>
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              宽高按 16:9 计算；安装时左右各留 5cm、上方留 10cm 散热空间。
            </div>
          </Panel>

          <Panel title="观看距离">
            <table className="data-table">
              <thead>
                <tr>
                  <th>标准</th>
                  <th>距离</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>沉浸距离</td>
                  <td className="mono">{result.immersive.toFixed(1)} m</td>
                  <td className="faint">约 40° 视场，影院感强，适合看电影与主机游戏</td>
                </tr>
                <tr style={{ background: 'color-mix(in srgb, var(--accent) 12%, transparent)' }}>
                  <td>舒适距离</td>
                  <td className="mono">{result.comfortable.toFixed(1)} m</td>
                  <td className="faint">约 30° 视场，一眼看全画面，日常追剧首选</td>
                </tr>
                <tr>
                  <td>清晰度下限</td>
                  <td className="mono">≥ {result.pixelLimit.toFixed(2)} m</td>
                  <td className="faint">{resolution.toUpperCase()} 屏在此距离外看不出像素颗粒</td>
                </tr>
              </tbody>
            </table>
            <div style={{ marginTop: 12 }}>
              <span className={`chip ${verdict?.ok ? 'chip-ok' : ''}`}>{verdict?.text}</span>
            </div>
          </Panel>

          <Panel title="按视距反推尺寸">
            <table className="data-table">
              <thead>
                <tr>
                  <th>视距</th>
                  <th>建议 4K 尺寸</th>
                  <th>建议 1080p 尺寸</th>
                </tr>
              </thead>
              <tbody>
                {[1.5, 2, 2.5, 3, 3.5, 4, 5].map(m => (
                  <tr key={m} style={Math.abs(Number(room) - m) < 0.25 ? { background: 'color-mix(in srgb, var(--accent) 12%, transparent)' } : undefined}>
                    <td>{m} m</td>
                    <td>{sizeFor(m, 15)} 英寸</td>
                    <td>{sizeFor(m, 9)} 英寸</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              4K 按 30° 视场、1080p 按 18° 视场估算，取整到常见规格（43–130 英寸）。
            </div>
          </Panel>
        </>
      )}

      <Panel title="经验值">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>客厅 3 m 视距，4K 65 英寸正好，75 英寸更沉浸；55 英寸会明显显小。</li>
          <li>屏幕中心大致与坐姿眼高齐平或略低 5–15cm，挂墙别过高。</li>
          <li>老电视换新常觉得「同尺寸更小」，因为边框变窄，按视距往上选一档更值。</li>
          <li>4K 片源不足时近距离看标清会糊，此时按舒适距离走更稳妥。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
