import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

type Mode = 'grid' | 'flex'

const JUSTIFY = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly']
const ALIGN = ['stretch', 'flex-start', 'center', 'flex-end', 'baseline']

export default function CssLayoutTool() {
  const [mode, setMode] = useState<Mode>('grid')
  // Grid
  const [cols, setCols] = useState('3')
  const [rows, setRows] = useState('2')
  const [colUnit, setColUnit] = useState('1fr')
  const [gap, setGap] = useState('12')
  // Flex
  const [direction, setDirection] = useState('row')
  const [wrap, setWrap] = useState('wrap')
  const [justify, setJustify] = useState('flex-start')
  const [align, setAlign] = useState('stretch')
  const [count, setCount] = useState('6')
  const toast = useToast()

  const css = mode === 'grid'
    ? `.container {\n  display: grid;\n  grid-template-columns: repeat(${cols}, ${colUnit});\n  grid-template-rows: repeat(${rows}, auto);\n  gap: ${gap}px;\n}`
    : `.container {\n  display: flex;\n  flex-direction: ${direction};\n  flex-wrap: ${wrap};\n  justify-content: ${justify};\n  align-items: ${align};\n  gap: ${gap}px;\n}`

  const previewStyle: React.CSSProperties = mode === 'grid'
    ? {
        display: 'grid',
        gridTemplateColumns: `repeat(${Number(cols) || 1}, ${colUnit})`,
        gridTemplateRows: `repeat(${Number(rows) || 1}, auto)`,
        gap: `${gap}px`,
      }
    : {
        display: 'flex',
        flexDirection: direction as React.CSSProperties['flexDirection'],
        flexWrap: wrap as React.CSSProperties['flexWrap'],
        justifyContent: justify,
        alignItems: align,
        gap: `${gap}px`,
      }

  return (
    <ToolLayout description="调参数就能看到布局效果，并直接拿到对应的 CSS。Grid 用于栅格排布，Flex 用于一维对齐与换行">
      <Panel title="布局模式">
        <Segmented
          value={mode}
          onChange={(v) => setMode(v)}
          options={[{ value: 'grid', label: 'Grid 网格' }, { value: 'flex', label: 'Flex 弹性' }]}
        />
      </Panel>

      <Panel title="参数">
        <div className="grid2">
          {mode === 'grid' ? (
            <>
              <Field label="列数">
                <Input type="number" value={cols} onChange={setCols} min={1} max={12} />
              </Field>
              <Field label="行数">
                <Input type="number" value={rows} onChange={setRows} min={1} max={12} />
              </Field>
              <Field label="列宽单位">
                <Select
                  value={colUnit}
                  onChange={setColUnit}
                  options={[
                    { value: '1fr', label: '1fr（等分）' },
                    { value: 'minmax(0, 1fr)', label: 'minmax(0, 1fr)' },
                    { value: 'minmax(200px, 1fr)', label: '最小 200px 自适应' },
                    { value: 'auto', label: 'auto（按内容）' },
                  ]}
                  ariaLabel="列宽单位"
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="主轴方向">
                <Select
                  value={direction}
                  onChange={setDirection}
                  options={[
                    { value: 'row', label: 'row 横向' }, { value: 'column', label: 'column 纵向' },
                    { value: 'row-reverse', label: 'row-reverse' }, { value: 'column-reverse', label: 'column-reverse' },
                  ]}
                  ariaLabel="主轴方向"
                />
              </Field>
              <Field label="换行">
                <Select
                  value={wrap}
                  onChange={setWrap}
                  options={[{ value: 'nowrap', label: 'nowrap 不换行' }, { value: 'wrap', label: 'wrap 换行' }, { value: 'wrap-reverse', label: 'wrap-reverse' }]}
                  ariaLabel="换行"
                />
              </Field>
              <Field label="主轴对齐 justify-content">
                <Select value={justify} onChange={setJustify} options={JUSTIFY.map((v) => ({ value: v, label: v }))} ariaLabel="主轴对齐" />
              </Field>
              <Field label="交叉轴对齐 align-items">
                <Select value={align} onChange={setAlign} options={ALIGN.map((v) => ({ value: v, label: v }))} ariaLabel="交叉轴对齐" />
              </Field>
              <Field label="子元素个数">
                <Input type="number" value={count} onChange={setCount} min={1} max={40} />
              </Field>
            </>
          )}
          <Field label="间距 gap（px）">
            <Input type="number" value={gap} onChange={setGap} min={0} max={80} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="预览"
        action={<Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(css); toast('CSS 已复制', 'success') }}>复制 CSS</Button>}
      >
        <div style={{ ...previewStyle, padding: 12, border: '1px dashed var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)', minHeight: 180 }}>
          {Array.from({ length: Math.min(40, Math.max(1, Number(count) || 6)) }, (_, i) => (
            <div key={i} style={{
              padding: '18px 12px', borderRadius: 'var(--radius-sm)', textAlign: 'center',
              background: `hsl(${(i * 37) % 360} 70% 60%)`, color: '#fff', fontSize: 13, minWidth: 60,
            }}>
              {i + 1}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <ResultBox value={css} rows={mode === 'grid' ? 6 : 8} />
        </div>
      </Panel>
    </ToolLayout>
  )
}
