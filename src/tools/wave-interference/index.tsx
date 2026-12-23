import { useCallback, useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented } from '../../shared/components/Controls'

const SIZE = 320

export default function WaveInterferenceTool() {
  const [wavelength, setWavelength] = useState(26)
  const [separation, setSeparation] = useState(90)
  const [phase, setPhase] = useState(0)
  const [mode, setMode] = useState<'two' | 'single'>('two')
  const [animate, setAnimate] = useState<'on' | 'off'>('on')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const phaseRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const frameRef = useRef(0)

  const render = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null
    if (!ctx) return
    const image = ctx.createImageData(SIZE, SIZE)
    const data = image.data
    const cx = SIZE / 2
    const cy = SIZE / 2
    const k = (Math.PI * 2) / wavelength
    const sources = mode === 'two'
      ? [
          { x: cx - separation / 2, y: cy, phase: phaseRef.current },
          { x: cx + separation / 2, y: cy, phase: phaseRef.current },
        ]
      : [{ x: cx, y: cy, phase: phaseRef.current }]
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        let sum = 0
        for (let s = 0; s < sources.length; s += 1) {
          const dx = x - sources[s].x
          const dy = y - sources[s].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          sum += Math.cos(k * dist - sources[s].phase) / Math.sqrt(1 + dist / 40)
        }
        const value = sum / sources.length
        const intensity = Math.round(((value + 1) / 2) * 255)
        const index = (y * SIZE + x) * 4
        data[index] = Math.round(intensity * 0.35)
        data[index + 1] = Math.round(intensity * 0.75)
        data[index + 2] = intensity
        data[index + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
    ctx.fillStyle = '#fef08a'
    sources.forEach((source) => {
      ctx.beginPath()
      ctx.arc(source.x, source.y, 3, 0, Math.PI * 2)
      ctx.fill()
    })
  }, [wavelength, separation, mode])

  useEffect(() => {
    render()
  }, [render])

  useEffect(() => {
    if (animate === 'off') return
    const loop = () => {
      frameRef.current += 1
      if (frameRef.current % 3 === 0) {
        phaseRef.current += 0.35
        render()
      }
      rafRef.current = window.requestAnimationFrame(loop)
    }
    rafRef.current = window.requestAnimationFrame(loop)
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [animate, render])

  return (
    <ToolLayout description="两个点波源的干涉图样：改波长与源间距看明暗条纹变化，直观理解双缝干涉">
      <Panel title="参数">
        <div className="row" style={{ gap: 18, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 6, minWidth: 150 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>波长 {wavelength}px</span>
            <Range value={wavelength} onChange={setWavelength} min={8} max={60} ariaLabel="波长" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 150 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>源间距 {separation}px</span>
            <Range value={separation} onChange={setSeparation} min={20} max={220} ariaLabel="源间距" />
          </div>
          <div className="stack" style={{ gap: 6, minWidth: 150 }}>
            <span className="faint" style={{ fontSize: 12.5 }}>相位 {phase}</span>
            <Range value={phase} onChange={(value) => { setPhase(value); phaseRef.current = value }} min={0} max={628} ariaLabel="相位" />
          </div>
          <Segmented value={mode} onChange={(value) => setMode(value)} options={[{ value: 'two', label: '双源干涉' }, { value: 'single', label: '单源波前' }]} />
          <Segmented value={animate} onChange={(value) => setAnimate(value)} options={[{ value: 'on', label: '动画' }, { value: 'off', label: '静止' }]} />
          <Button variant="ghost" onClick={() => { phaseRef.current = 0; setPhase(0); render() }}>相位归零</Button>
        </div>
      </Panel>

      <Panel title="干涉图样">
        <canvas ref={canvasRef} width={SIZE} height={SIZE} style={{ width: '100%', maxWidth: 420, borderRadius: 12, display: 'block' }} />
        <p className="faint" style={{ marginTop: 10, marginBottom: 0, fontSize: 12.5, lineHeight: 1.8 }}>
          每个像素的亮度等于两个球面波在该点的叠加振幅。波峰遇波峰变亮（相长干涉），波峰遇波谷变暗（相消干涉），
          所以条纹的位置只由波长和源间距决定，与波的强度无关。把源间距调大可以看到条纹变密。
        </p>
      </Panel>
    </ToolLayout>
  )
}
