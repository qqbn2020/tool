import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Select } from '../../shared/components/Controls'
import { SENSORS, computeFocal } from './focal'

export default function FocalEquivalentTool() {
  const [focal, setFocal] = useState('35')
  const [sensor, setSensor] = useState('ff')
  const [distance, setDistance] = useState('10')

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: computeFocal({ focal: Number(focal), sensor, distance: Number(distance) }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '计算失败' }
    }
  }, [focal, sensor, distance])

  return (
    <ToolLayout title="等效焦距与视场角" description="换个画幅，这支镜头相当于多少毫米；站多远能拍多宽">
      <Panel title="参数">
        <div className="grid2">
          <Field label="实际焦距（mm）">
            <Input value={focal} onChange={setFocal} ariaLabel="焦距" />
          </Field>
          <Field label="画幅">
            <Select value={sensor} onChange={setSensor} ariaLabel="画幅" options={SENSORS.map((item) => ({ value: item.key, label: item.label }))} />
          </Field>
          <Field label="拍摄距离（m）">
            <Input value={distance} onChange={setDistance} ariaLabel="拍摄距离" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel title="换算结果">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip" style={{ color: '#fff', background: '#0d9488', border: 'none' }}>
                等效 {result.data.equivalent} mm · {result.data.category}
              </span>
              <span className="chip">裁切系数 {result.data.cropFactor}×</span>
              <span className="chip">水平视场角 {result.data.fovHorizontal}°</span>
              <span className="chip">垂直 {result.data.fovVertical}°</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>对角视场角</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.fovDiagonal}°</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>厂商标注视角通常用这个</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>{distance} m 处画面覆盖</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                    {result.data.coverageWidth} × {result.data.coverageHeight} m
                  </td>
                  <td className="faint" style={{ padding: '6px 8px' }}>水平 × 垂直</td>
                </tr>
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td className="faint" style={{ padding: '6px 8px' }}>该距离拍满 1 米宽</td>
                  <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{result.data.focalForOneMetre} mm</td>
                  <td className="faint" style={{ padding: '6px 8px' }}>等效 {Math.round(result.data.focalForOneMetre * result.data.cropFactor)} mm</td>
                </tr>
              </tbody>
            </table>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="各画幅对照">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>画幅</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>裁切系数</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>{focal}mm 的等效焦距</th>
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>水平视角</th>
                  </tr>
                </thead>
                <tbody>
                  {SENSORS.map((item) => {
                    const diagonal = Math.sqrt(item.width * item.width + item.height * item.height)
                    const crop = (Math.sqrt(36 * 36 + 24 * 24) / diagonal)
                    return (
                      <tr key={item.key} style={{ borderTop: '1px solid var(--line)' }}>
                        <td style={{ padding: '6px 8px' }}>{item.label}</td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{crop.toFixed(2)}×</td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>{Math.round(Number(focal) * crop)} mm</td>
                        <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                          {(2 * Math.atan(item.width / (2 * Number(focal))) * 180 / Math.PI).toFixed(1)}°
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="计算失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>等效焦距 = 实际焦距 × 裁切系数，裁切系数 = 35mm 画幅对角线 43.27mm ÷ 传感器对角线。</li>
          <li>视场角 = 2·atan(边长 / (2×焦距))，用薄透镜近似，不含镜头呼吸与畸变带来的实际视角差。</li>
          <li>「能拍多宽」按直线距离估算，不考虑俯仰、透视与镜头畸变；拍建筑建议留 10% 余量。</li>
          <li>等效焦距只统一视角，不统一景深与透视：同样等效焦距，小画幅的景深更深。</li>
          <li>手机多摄的「等效焦距」由厂商标定，实际传感器裁切比例可能与标称不同。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
