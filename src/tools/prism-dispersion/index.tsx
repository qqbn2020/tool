import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Range } from '../../shared/components/Controls'

const W = 720
const H = 420

const SPECTRUM = [
  { name: '红', wavelength: 700, color: '#ff2d2d', n: 1.513 },
  { name: '橙', wavelength: 620, color: '#ff8c1a', n: 1.516 },
  { name: '黄', wavelength: 580, color: '#ffe11a', n: 1.519 },
  { name: '绿', wavelength: 530, color: '#3ddc4a', n: 1.523 },
  { name: '青', wavelength: 490, color: '#22d3ee', n: 1.527 },
  { name: '蓝', wavelength: 460, color: '#3b82f6', n: 1.531 },
  { name: '紫', wavelength: 420, color: '#8b5cf6', n: 1.538 },
]

export default function PrismDispersionTool() {
  const [incident, setIncident] = useState(38)
  const [apex, setApex] = useState(60)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    ctx.fillStyle = '#05080f'
    ctx.fillRect(0, 0, W, H)

    const apexRad = (apex * Math.PI) / 180
    const halfBase = Math.tan(apexRad / 2) * 150
    const tipY = 90
    const top = { x: W / 2, y: tipY }
    const left = { x: W / 2 - halfBase, y: tipY + 150 }
    const right = { x: W / 2 + halfBase, y: tipY + 150 }

    const gradient = ctx.createLinearGradient(left.x, left.y, right.x, top.y)
    gradient.addColorStop(0, 'rgba(148,197,255,0.22)')
    gradient.addColorStop(1, 'rgba(226,240,255,0.36)')
    ctx.beginPath()
    ctx.moveTo(top.x, top.y)
    ctx.lineTo(right.x, right.y)
    ctx.lineTo(left.x, left.y)
    ctx.closePath()
    ctx.fillStyle = gradient
    ctx.fill()
    ctx.strokeStyle = 'rgba(191,219,254,0.85)'
    ctx.lineWidth = 2
    ctx.stroke()

    const entryY = tipY + 86
    const entryX = left.x + (right.x - left.x) * 0.36
    const entry = { x: entryX, y: entryY }

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(20, entryY - Math.tan((incident * Math.PI) / 180) * (entryX - 20))
    ctx.lineTo(entry.x, entry.y)
    ctx.stroke()

    const baseDeviation = incident + apex - 42
    SPECTRUM.forEach((band, index) => {
      const spread = (band.n - 1.513) * 420
      const angle = ((baseDeviation + spread - 20 + index * 1.6) * Math.PI) / 180
      const length = 300
      ctx.strokeStyle = band.color
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(entry.x, entry.y)
      ctx.lineTo(entry.x + Math.cos(angle) * length, entry.y + Math.sin(angle) * length)
      ctx.stroke()
      ctx.fillStyle = band.color
      ctx.font = '12px system-ui, sans-serif'
      ctx.fillText(band.name, entry.x + Math.cos(angle) * (length + 6), entry.y + Math.sin(angle) * (length + 6))
    })

    ctx.fillStyle = 'rgba(226,232,240,0.85)'
    ctx.font = '13px system-ui, sans-serif'
    ctx.fillText('入射白光束', 24, entryY - 34)
    ctx.fillText('棱镜折射率随波长增大而增大 → 紫光偏折最大', 24, H - 22)
  }, [incident, apex])

  return (
    <ToolLayout description="三棱镜色散演示：白光进入棱镜后按波长分离成七色光谱，可调入射角与顶角">
      <Panel title="参数">
        <div className="row" style={{ gap: 24, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6, minWidth: 200 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>入射角 {incident}°</span>
            <Range value={incident} onChange={setIncident} min={0} max={80} ariaLabel="入射角" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 200 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>棱镜顶角 {apex}°</span>
            <Range value={apex} onChange={setApex} min={30} max={90} ariaLabel="顶角" />
          </div>
        </div>
      </Panel>

      <Panel title="光路">
        <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <thead>
            <tr>
              <th style={{ width: 80 }}>色光</th>
              <th style={{ width: 120 }}>波长 (nm)</th>
              <th>折射率 n</th>
            </tr>
          </thead>
          <tbody>
            {SPECTRUM.map((band) => (
              <tr key={band.name}>
                <td style={{ color: band.color }}>{band.name}</td>
                <td className="mono">{band.wavelength}</td>
                <td className="mono">{band.n.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5, lineHeight: 1.8 }}>
          白光其实是各色光混合而成。玻璃对不同波长的折射率不同（正常色散：波长越短折射率越大），
          所以紫光偏折得比红光多，出射后就散成一条彩色光带。彩虹的形成原理与此相同。
        </p>
      </Panel>
    </ToolLayout>
  )
}
