import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'

const PRESETS = [
  ['16:9', '宽屏视频、PPT'],
  ['9:16', '竖屏短视频'],
  ['4:3', '老电视、相机'],
  ['3:2', '单反照片'],
  ['1:1', '头像、商品主图'],
  ['21:9', '带鱼屏'],
  ['2.35:1', '宽银幕电影'],
  ['3:4', '小红书竖图'],
]

const round = (value: number, precision = 2): number => Math.round(value * 10 ** precision) / 10 ** precision

export default function AspectRatioTool() {
  const [ratio, setRatio] = useState('16:9')
  const [known, setKnown] = useState<'width' | 'height'>('width')
  const [size, setSize] = useState('1920')
  const [box, setBox] = useState('1280x720')

  const out = useMemo(() => {
    const match = ratio.trim().match(/^([\d.]+)\s*[:/x]\s*([\d.]+)$/)
    const knownValue = Number(size)
    if (!match || !Number.isFinite(knownValue) || knownValue <= 0) {
      return { error: '比例请写成 16:9，边长填正数' }
    }
    const w = Number(match[1])
    const h = Number(match[2])
    if (w <= 0 || h <= 0) return { error: '比例两端都要大于 0' }
    const width = known === 'width' ? knownValue : (knownValue * w) / h
    const height = known === 'width' ? (knownValue * h) / w : knownValue
    const decimal = w / h
    const boxMatch = box.trim().match(/^([\d.]+)\s*[x×*]\s*([\d.]+)$/)
    let fitted: { width: number; height: number; padX: number; padY: number; scale: number } | null = null
    if (boxMatch) {
      const boxW = Number(boxMatch[1])
      const boxH = Number(boxMatch[2])
      if (boxW > 0 && boxH > 0) {
        const unit = Math.min(boxW / w, boxH / h)
        const fittedW = w * unit
        const fittedH = h * unit
        fitted = {
          width: round(fittedW),
          height: round(fittedH),
          padX: round((boxW - fittedW) / 2),
          padY: round((boxH - fittedH) / 2),
          scale: round(fittedW / width, 3),
        }
      }
    }
    return {
      error: '',
      width: round(width),
      height: round(height),
      decimal: round(decimal),
      ratioText: `${w}:${h}`,
      gcd: (() => {
        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
        if (!Number.isInteger(w) || !Number.isInteger(h)) return ''
        const divisor = gcd(w, h)
        return `${w / divisor}:${h / divisor}`
      })(),
      fitted,
    }
  }, [ratio, known, size, box])

  return (
    <ToolLayout title="宽高比计算" description="切图、做封面、给视频加黑边，先算准另一条边再动手">
      <Panel
        title="比例与已知边"
        action={
          <Segmented
            value={known}
            onChange={(value) => setKnown(value as 'width' | 'height')}
            options={[
              { value: 'width', label: '已知宽' },
              { value: 'height', label: '已知高' },
            ]}
          />
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="宽高比" inline hint="如 16:9">
            <Input value={ratio} onChange={setRatio} placeholder="16:9" ariaLabel="宽高比" />
          </Field>
          <Field label={known === 'width' ? '宽（px）' : '高（px）'} inline>
            <Input value={size} onChange={setSize} type="number" min={1} ariaLabel="已知边长" />
          </Field>
          <Field label="容器尺寸" inline hint="如 1280x720，用于算适配">
            <Input value={box} onChange={setBox} placeholder="1280x720" ariaLabel="容器尺寸" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="结果">
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 170 }}>尺寸</td>
                <td className="mono" style={{ fontSize: 16 }}>{out.width} × {out.height} px</td>
              </tr>
              <tr>
                <td>比例值</td>
                <td className="mono">{out.ratioText} ≈ {out.decimal}{out.gcd && out.gcd !== out.ratioText ? `（化简 ${out.gcd}）` : ''}</td>
              </tr>
              {out.fitted && (
                <>
                  <tr>
                    <td>容器内等比缩放</td>
                    <td className="mono">{out.fitted.width} × {out.fitted.height} px（相对原尺寸缩放 {out.fitted.scale}×）</td>
                  </tr>
                  <tr>
                    <td>左右 / 上下留白</td>
                    <td className="mono">左右各 {out.fitted.padX} px，上下各 {out.fitted.padY} px</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10 }}>
            CSS 里可以直接写 <code className="mono">aspect-ratio: 16 / 9;</code>，配合 <code className="mono">object-fit: cover</code> 或 <code className="mono">contain</code> 决定是裁切还是留白。
          </p>
        </Panel>
      )}

      <Panel title="常见比例">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 100 }}>比例</th>
              <th style={{ width: 130 }}>小数</th>
              <th>典型用途</th>
            </tr>
          </thead>
          <tbody>
            {PRESETS.map(([value, use]) => {
              const [w, h] = value.split(':').map(Number)
              return (
                <tr key={value}>
                  <td className="mono">{value}</td>
                  <td className="mono faint">{round(w / h)}</td>
                  <td>{use}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
