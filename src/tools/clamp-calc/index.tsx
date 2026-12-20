import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const VIEWPORTS = [320, 375, 414, 768, 1024, 1280, 1440, 1920]

const round = (value: number, digits = 4): number => Number(value.toFixed(digits))

interface ClampOut {
  error: string
  css: string
  range: string
  slope: number
  intercept: number
  rows: { width: number; raw: number; clamped: number; limited: boolean }[]
}

export default function ClampCalcTool() {
  const [minSize, setMinSize] = useState('16')
  const [maxSize, setMaxSize] = useState('24')
  const [minVw, setMinVw] = useState('375')
  const [maxVw, setMaxVw] = useState('1440')
  const [rootSize, setRootSize] = useState('16')
  const [useRem, setUseRem] = useState<'rem' | 'px'>('rem')
  const toast = useToast()

  const out: ClampOut = useMemo(() => {
    const minS = Number(minSize)
    const maxS = Number(maxSize)
    const minW = Number(minVw)
    const maxW = Number(maxVw)
    const root = Number(rootSize) || 16
    const empty: ClampOut = { error: '', css: '', range: '', slope: 0, intercept: 0, rows: [] }
    if (![minS, maxS, minW, maxW, root].every((value) => Number.isFinite(value)) || maxW <= minW || minS <= 0 || maxS <= 0) {
      return { ...empty, error: '请填写有效数字，且最大屏宽要大于最小屏宽、字号要大于 0' }
    }
    const slopeVw = ((maxS - minS) / (maxW - minW)) * 100
    const interceptPx = minS - (slopeVw / 100) * minW
    const toUnit = (px: number) => (useRem === 'rem' ? `${round(px / root)}rem` : `${round(px, 2)}px`)
    const preferred = `${round(slopeVw)}vw ${interceptPx >= 0 ? '+' : '-'} ${toUnit(Math.abs(interceptPx))}`
    const css = `font-size: clamp(${toUnit(minS)}, ${preferred}, ${toUnit(maxS)});`
    const range = `min: ${toUnit(minS)} · max: ${toUnit(maxS)} · 断点 ${minW}px → ${maxW}px`
    const rows = VIEWPORTS.map((width) => {
      const raw2 = interceptPx + (slopeVw / 100) * width
      const clamped = Math.min(maxS, Math.max(minS, raw2))
      return { width, raw: round(raw2, 2), clamped: round(clamped, 2), limited: clamped !== raw2 }
    })
    return { error: '', css, range, slope: round(slopeVw), intercept: round(interceptPx, 2), rows }
  }, [minSize, maxSize, minVw, maxVw, rootSize, useRem])

  return (
    <ToolLayout title="clamp 流体字号" description="别再写五个媒体查询：两行公式就能让字号在两个断点之间线性过渡">
      <Panel
        title="参数"
        action={
          <select
            value={useRem}
            onChange={(event) => setUseRem(event.target.value as 'rem' | 'px')}
            aria-label="单位"
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
          >
            <option value="rem">输出 rem</option>
            <option value="px">输出 px</option>
          </select>
        }
      >
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="最小字号" inline hint="px">
            <Input value={minSize} onChange={setMinSize} type="number" min={1} ariaLabel="最小字号" />
          </Field>
          <Field label="最大字号" inline hint="px">
            <Input value={maxSize} onChange={setMaxSize} type="number" min={1} ariaLabel="最大字号" />
          </Field>
          <Field label="起始屏宽" inline hint="px">
            <Input value={minVw} onChange={setMinVw} type="number" min={1} ariaLabel="起始屏宽" />
          </Field>
          <Field label="结束屏宽" inline hint="px">
            <Input value={maxVw} onChange={setMaxVw} type="number" min={1} ariaLabel="结束屏宽" />
          </Field>
          <Field label="根字号" inline hint="html font-size">
            <Input value={rootSize} onChange={setRootSize} type="number" min={1} ariaLabel="根字号" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法计算">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel
            title="CSS"
            action={
              <Button variant="ghost" onClick={() => copyText(out.css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
                复制
              </Button>
            }
          >
            <ResultBox value={out.css} rows={2} />
            <p className="mono faint" style={{ marginTop: 10 }}>
              {out.range}　斜率 {out.slope}vw　截距 {out.intercept}px
            </p>
          </Panel>

          <Panel title="各屏宽实际字号">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>视口宽度</th>
                  <th style={{ width: 120 }}>线性值</th>
                  <th style={{ width: 130 }}>实际生效</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {out.rows?.map((row) => (
                  <tr key={row.width}>
                    <td className="mono">{row.width}px</td>
                    <td className="mono">{row.raw}px</td>
                    <td className="mono">{row.clamped}px</td>
                    <td className="faint">{row.limited ? '被 clamp 的上下限拦住' : '按斜率线性过渡'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="faint" style={{ marginTop: 10 }}>
              加 0.5px 到上限（如 <code className="mono">calc(1rem + 0.5px)</code>）能让浏览器在极端缩放下仍保留可读性，是常见的兜底写法。
            </p>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
