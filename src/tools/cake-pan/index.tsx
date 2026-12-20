import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const area = (shape: 'round' | 'square', a: number, b: number) =>
  shape === 'round' ? Math.PI * (a / 2) * (b / 2) : a * b

export default function CakePanTool() {
  const [fromShape, setFromShape] = useState<'round' | 'square'>('round')
  const [fromA, setFromA] = useState('18')
  const [fromB, setFromB] = useState('18')
  const [toShape, setToShape] = useState<'round' | 'square'>('round')
  const [toA, setToA] = useState('20')
  const [toB, setToB] = useState('20')
  const [depthFrom, setDepthFrom] = useState('5')
  const [depthTo, setDepthTo] = useState('5')
  const toast = useToast()

  const result = useMemo(() => {
    const a1 = Math.max(1, Number(fromA) || 1)
    const b1 = fromShape === 'round' ? a1 : Math.max(1, Number(fromB) || 1)
    const a2 = Math.max(1, Number(toA) || 1)
    const b2 = toShape === 'round' ? a2 : Math.max(1, Number(toB) || 1)
    const d1 = Math.max(0.5, Number(depthFrom) || 5)
    const d2 = Math.max(0.5, Number(depthTo) || 5)
    const areaFrom = area(fromShape, a1, b1)
    const areaTo = area(toShape, a2, b2)
    const volumeFrom = areaFrom * d1
    const volumeTo = areaTo * d2
    const ratio = volumeTo / volumeFrom
    // 面糊变厚时时间略延长：按厚度比的立方根缩放，限制在 0.7–1.35
    const timeFactor = Math.min(1.35, Math.max(0.7, Math.cbrt(d2 / d1)))
    return {
      areaFrom,
      areaTo,
      volumeFrom,
      volumeTo,
      ratio,
      timeFactor,
      equivalent: Math.sqrt((areaFrom * (toShape === 'round' ? 4 : 1)) / Math.PI),
    }
  }, [fromShape, fromA, fromB, toShape, toA, toB, depthFrom, depthTo])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`原模具：${fromShape === 'round' ? `圆模 ${fromA} cm` : `方模 ${fromA} × ${fromB} cm`}，深度 ${depthFrom} cm`)
    lines.push(`新模具：${toShape === 'round' ? `圆模 ${toA} cm` : `方模 ${toA} × ${toB} cm`}，深度 ${depthTo} cm`)
    lines.push('')
    lines.push(`底面积：${result.areaFrom.toFixed(0)} → ${result.areaTo.toFixed(0)} cm²（${(result.areaTo / result.areaFrom).toFixed(2)} 倍）`)
    lines.push(`体积：${result.volumeFrom.toFixed(0)} → ${result.volumeTo.toFixed(0)} cm³（${result.ratio.toFixed(2)} 倍）`)
    lines.push('')
    lines.push(`把所有配方用量乘以 ${result.ratio.toFixed(2)}：`)
    lines.push(`例如面粉 200 g → ${(200 * result.ratio).toFixed(0)} g，鸡蛋 3 个 → ${(3 * result.ratio).toFixed(1)} 个`)
    lines.push('')
    lines.push(`烘焙时间：原时间的 ${result.timeFactor.toFixed(2)} 倍左右`)
    lines.push(`温度：面糊更厚时下调 5–10 °C，更薄时上调 5 °C，总时间以牙签扎中心不粘为准`)
    return lines.join('\n')
  }, [result, fromShape, fromA, fromB, toShape, toA, toB, depthFrom, depthTo])

  return (
    <ToolLayout
      title="烤盘尺寸换算"
      description="换模具时配方要按体积而不是直径缩放：18 cm 圆模换 20 cm，用量要乘 1.23 倍。填两个模具的尺寸与深度，直接给出倍数与时间调整。"
    >
      <Panel title="原模具">
        <div className="grid2">
          <Field label="形状">
            <Segmented
              value={fromShape}
              onChange={value => setFromShape(value as 'round' | 'square')}
              options={[
                { value: 'round', label: '圆模' },
                { value: 'square', label: '方模' },
              ]}
            />
          </Field>
          <Field label={fromShape === 'round' ? '直径（cm）' : '长（cm）'}>
            <Input value={fromA} onChange={setFromA} type="number" min={1} ariaLabel="原模具尺寸" />
          </Field>
          {fromShape === 'square' && (
            <Field label="宽（cm）">
              <Input value={fromB} onChange={setFromB} type="number" min={1} ariaLabel="原模具宽度" />
            </Field>
          )}
          <Field label="深度（cm）">
            <Input value={depthFrom} onChange={setDepthFrom} type="number" min={0.5} step={0.5} ariaLabel="原模具深度" />
          </Field>
        </div>
      </Panel>

      <Panel title="新模具">
        <div className="grid2">
          <Field label="形状">
            <Segmented
              value={toShape}
              onChange={value => setToShape(value as 'round' | 'square')}
              options={[
                { value: 'round', label: '圆模' },
                { value: 'square', label: '方模' },
              ]}
            />
          </Field>
          <Field label={toShape === 'round' ? '直径（cm）' : '长（cm）'}>
            <Input value={toA} onChange={setToA} type="number" min={1} ariaLabel="新模具尺寸" />
          </Field>
          {toShape === 'square' && (
            <Field label="宽（cm）">
              <Input value={toB} onChange={setToB} type="number" min={1} ariaLabel="新模具宽度" />
            </Field>
          )}
          <Field label="深度（cm）">
            <Input value={depthTo} onChange={setDepthTo} type="number" min={0.5} step={0.5} ariaLabel="新模具深度" />
          </Field>
        </div>
      </Panel>

      <Panel title="换算结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">配方 × {result.ratio.toFixed(2)}</span>
          <span className="chip mono">面积 {result.areaFrom.toFixed(0)} → {result.areaTo.toFixed(0)} cm²</span>
          <span className="chip mono">时间 × {result.timeFactor.toFixed(2)}</span>
        </div>
        <div className="faint" style={{ marginTop: 10 }}>
          深度相同时，面积比就等于用量比。同面积下圆模比方模少用约 21% 面糊（圆面积 = πr²，方形按边长平方）。
        </div>
      </Panel>

      <Panel
        title="换算说明"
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="提示">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>模具高度不同时按体积比缩放，蛋糕厚度才一致；只按面积换算会烤出厚薄不同的成品。</li>
          <li>面糊变厚要降温延时，变薄要升温短烤，否则外焦内生或表面开裂。</li>
          <li>鸡蛋这类不好拆分的原料，先算出倍数再按克数称量比「凑整数个」更准。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
