import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { FORMATS, computeDof, formatDistance } from './dof'

export default function DepthOfFieldTool() {
  const [format, setFormat] = useState('ff')
  const [focal, setFocal] = useState('35')
  const [aperture, setAperture] = useState('8')
  const [distance, setDistance] = useState('5')

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: computeDof({ format, focal: Number(focal), aperture: Number(aperture), distance: Number(distance) }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [format, focal, aperture, distance])

  const preset = FORMATS.find((item) => item.key === format) ?? FORMATS[0]

  return (
    <ToolLayout title="景深与超焦距计算" description="焦点放在哪、光圈开到几，才能让该实的地方都实">
      <Panel title="参数">
        <div className="grid2">
          <Field label="画幅">
            <Select value={format} onChange={setFormat} ariaLabel="画幅" options={FORMATS.map((item) => ({ value: item.key, label: item.label }))} />
          </Field>
          <Field label="焦距（mm）">
            <Input value={focal} onChange={setFocal} ariaLabel="焦距" />
          </Field>
          <Field label="光圈 f/">
            <Input value={aperture} onChange={setAperture} ariaLabel="光圈" />
          </Field>
          <Field label="对焦距离（m）">
            <Input value={distance} onChange={setDistance} ariaLabel="对焦距离" />
          </Field>
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
          当前画幅容许弥散圆 c = {preset?.coc} mm（{preset?.width}×{preset?.height} mm）
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="计算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip chip-ok">
                景深 {result.data.farIsInfinity ? formatDistance(result.data.near) + ' → ∞' : formatDistance(result.data.near) + ' → ' + formatDistance(result.data.far)}
              </span>
              <span className="chip">总景深 {result.data.farIsInfinity ? '无穷远' : formatDistance(result.data.total)}</span>
              <span className="chip chip-warn">超焦距 {formatDistance(result.data.hyperfocal)}</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>清晰起点（近界）</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{formatDistance(result.data.near)}</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>焦点前 {formatDistance(result.data.frontDepth)} 都算清晰</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>清晰终点（远界）</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                    {result.data.farIsInfinity ? '∞' : formatDistance(result.data.far)}
                  </td>
                  <td className="faint" style={{ padding: '6px 8px' }}>
                    {result.data.farIsInfinity ? '对焦距离已达超焦距' : '焦点后 ' + formatDistance(result.data.backDepth) + ' 都算清晰'}
                  </td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>前后景深比例</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                    {result.data.farIsInfinity ? '前 ' + result.data.frontRatio + '% · 后 ∞' : result.data.frontRatio + ' : ' + result.data.backRatio}
                  </td>
                  <td className="faint" style={{ padding: '6px 8px' }}>大光圈时近似 1:1，广角远对焦时后景深远大于前景深</td>
                </tr>
              </tbody>
            </table>
            <div style={{ fontSize: 13, marginTop: 10, lineHeight: 1.9 }}>{result.data.verdict}</div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>用薄透镜公式 + 画幅标准弥散圆（全画幅 0.029mm、APS-C 0.019mm、M4/3 0.015mm），与各厂景深刻度尺略有差异。</li>
          <li>超焦距 = f²/(N·c) + f：把焦点放在这个距离，近界到无穷远都能接受；实拍可略后移一点换取前景。</li>
          <li>越靠近被摄体、焦距越长、光圈越大，景深越浅；画幅越小，同参数下景深越深。</li>
          <li>不做衍射极限、镜头像差与放大倍率修正（微距在 1:1 附近实际景深比公式更浅）。</li>
          <li>本工具只算几何景深，画质是否「够锐」还取决于像素密度与观看尺寸。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
