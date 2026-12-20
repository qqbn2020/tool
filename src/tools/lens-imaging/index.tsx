import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Mode = 'image' | 'object'

export default function LensImagingTool() {
  const [focal, setFocal] = useState('50')
  const [mode, setMode] = useState<Mode>('object')
  const [value, setValue] = useState('200')
  const toast = useToast()

  const result = useMemo(() => {
    const f = Number(focal)
    const x = Number(value)
    if (!Number.isFinite(f) || f === 0) return { ok: false as const, error: '焦距不能为 0' }
    if (!Number.isFinite(x) || x === 0) return { ok: false as const, error: '请输入有效距离' }
    let objectDistance: number
    let imageDistance: number
    if (mode === 'object') {
      objectDistance = x
      const denom = objectDistance - f
      if (Math.abs(denom) < 1e-9) return { ok: false as const, error: '物距等于焦距，像在无穷远，无法成像' }
      imageDistance = (objectDistance * f) / denom
    } else {
      imageDistance = x
      const denom = imageDistance - f
      if (Math.abs(denom) < 1e-9) return { ok: false as const, error: '像距等于焦距，对应物距无穷远' }
      objectDistance = (imageDistance * f) / denom
    }
    const magnification = -imageDistance / objectDistance
    const real = imageDistance > 0
    return {
      ok: true as const,
      f,
      objectDistance,
      imageDistance,
      magnification,
      real,
      upright: magnification > 0,
      size: Math.abs(magnification),
    }
  }, [focal, mode, value])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`焦距 f = ${result.f} mm`)
    lines.push(`物距 u = ${result.objectDistance.toFixed(2)} mm`)
    lines.push(`像距 v = ${result.imageDistance.toFixed(2)} mm`)
    lines.push(`放大率 m = ${result.magnification.toFixed(3)}（${result.size.toFixed(2)} 倍）`)
    lines.push('')
    lines.push(`成像性质：${result.real ? '实像，可投在屏上' : '虚像，只能用眼睛观察'}`)
    lines.push(`像的方向：${result.upright ? '正立' : '倒立'}`)
    lines.push(`等效 35mm 视角参考：${((2 * Math.atan(18 / result.f)) * 180 / Math.PI).toFixed(1)}°`)
    lines.push(`物在 ${(result.f * 2).toFixed(1)} mm（2f）时放大率 1:1`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout
      title="薄透镜成像计算"
      description="按 1/f = 1/u + 1/v 求物距、像距、放大率与成像性质，判断实像虚像、正立倒立。"
    >
      <Panel title="参数">
        <div className="grid2">
          <Field label="焦距 f（mm）" hint="凸透镜为正，凹透镜填负数">
            <Input value={focal} onChange={setFocal} type="number" step={1} ariaLabel="焦距" />
          </Field>
          <Field label="求解方式">
            <Segmented
              value={mode}
              onChange={next => setMode(next as Mode)}
              options={[
                { value: 'object', label: '已知物距' },
                { value: 'image', label: '已知像距' },
              ]}
            />
          </Field>
          <Field label={mode === 'object' ? '物距 u（mm）' : '像距 v（mm）'}>
            <Input value={value} onChange={setValue} type="number" step={1} ariaLabel="距离" />
          </Field>
        </div>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">m = {result.magnification.toFixed(2)}×</span>
            <span className="chip mono">{result.real ? '实像' : '虚像'}</span>
            <span className="chip mono">{result.upright ? '正立' : '倒立'}</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>物距 u</td><td className="mono">{result.objectDistance.toFixed(2)} mm</td></tr>
              <tr><td>像距 v</td><td className="mono">{result.imageDistance.toFixed(2)} mm</td></tr>
              <tr><td>放大率 m = −v/u</td><td className="mono">{result.magnification.toFixed(4)}</td></tr>
              <tr><td>像高（物高 1 时）</td><td className="mono">{result.size.toFixed(3)}</td></tr>
              <tr><td>像的位置</td><td className="mono">{result.real ? '透镜另一侧' : '与物同侧'}</td></tr>
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本报告"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={9} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>薄透镜公式：1/f = 1/u + 1/v，符号约定为实正虚负；放大率 m = −v/u，负号表示倒立。</li>
          <li>物距大于 2f 成缩小倒立实像（相机），f 与 2f 之间成放大倒立实像（投影仪），小于 f 成放大正立虚像（放大镜）。</li>
          <li>忽略透镜厚度与像差，实际镜头还需考虑主平面位置与畸变。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
