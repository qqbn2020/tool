import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'

const PRESETS: { name: string; points: string }[] = [
  { name: '三角形', points: '50% 0%, 100% 100%, 0% 100%' },
  { name: '倒三角', points: '0% 0%, 100% 0%, 50% 100%' },
  { name: '斜切', points: '0% 0%, 100% 0%, 100% 88%, 0% 100%' },
  { name: '箭头', points: '0% 30%, 65% 30%, 65% 0%, 100% 50%, 65% 100%, 65% 70%, 0% 70%' },
  { name: '对话框', points: '0% 0%, 100% 0%, 100% 82%, 72% 82%, 78% 100%, 62% 82%, 0% 82%' },
  { name: '六边形', points: '25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%' },
  { name: '菱形', points: '50% 0%, 100% 50%, 50% 100%, 0% 50%' },
  { name: '星星', points: '50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%' },
  { name: '票根', points: '0% 0%, 100% 0%, 100% 50%, 90% 55%, 100% 60%, 100% 100%, 0% 100%, 0% 60%, 10% 55%, 0% 50%' },
]

export default function ClipPathTool() {
  const [points, setPoints] = useState(PRESETS[0].points)
  const [color, setColor] = useState('#22d3ee')
  const [size, setSize] = useState('280')

  const parsed = useMemo(() => {
    const list = points
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const pair = item.split(/\s+/)
        const num = (raw: string) => (raw === undefined ? NaN : Number(raw.replace('%', '')))
        return { x: num(pair[0]), y: num(pair[1]) }
      })
    const invalid = list.some((p) => Number.isNaN(p.x) || Number.isNaN(p.y))
    return { list, invalid }
  }, [points])

  const css = parsed.invalid || parsed.list.length < 3
    ? '/* 至少 3 个点，格式：50% 0%, 100% 100%, 0% 100% */'
    : `clip-path: polygon(${parsed.list.map((p) => `${p.x}% ${p.y}%`).join(', ')});`

  const side = Math.max(120, Math.min(480, Number(size) || 280))

  return (
    <ToolLayout title="clip-path 多边形生成" description="polygon() 的坐标是「左上角为 0 0」的百分比，顺时针写才不会自交出奇怪形状">
      <Panel title="预设">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {PRESETS.map((preset) => (
            <Button key={preset.name} variant={preset.points === points ? 'primary' : 'ghost'} onClick={() => setPoints(preset.points)}>
              {preset.name}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel title="顶点">
        <Field label="坐标列表" hint="逗号分隔，每点写成「x% y%」，从左上角顺时针">
          <TextBox value={points} onChange={setPoints} rows={3} />
        </Field>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <Field label="填充色" inline>
            <Input value={color} onChange={setColor} ariaLabel="填充色" style={{ width: 120 }} />
          </Field>
          <Field label="预览边长（px）" inline>
            <Input value={size} onChange={setSize} type="number" min={120} max={480} step={20} ariaLabel="预览边长" style={{ width: 120 }} />
          </Field>
          <div className="chip mono">{parsed.list.length} 个顶点{parsed.invalid ? ' · 有非法坐标' : ''}</div>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
          <div
            style={{
              width: side,
              height: side,
              background: `linear-gradient(135deg, ${color}, ${color}88)`,
              clipPath: parsed.invalid ? 'none' : `polygon(${parsed.list.map((p) => `${p.x}% ${p.y}%`).join(', ')})`,
            }}
          />
        </div>
      </Panel>

      <Panel title="代码">
        <ResultBox value={css} rows={4} />
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          Safari 需要 <span className="mono">-webkit-clip-path</span> 前缀；要让子元素不被裁切到丢失事件，可用 <span className="mono">clip-path</span> 只裁背景层。
        </p>
      </Panel>
    </ToolLayout>
  )
}
