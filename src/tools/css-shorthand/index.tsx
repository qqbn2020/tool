import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SIDES = ['top', 'right', 'bottom', 'left']
const SHORTHANDS = ['margin', 'padding', 'inset']

const splitValues = (v: string) => v.trim().split(/\s+/).filter(Boolean)

const toFour = (vals: string[]) => {
  const t = vals[0] ?? '0'
  const r = vals[1] ?? t
  const b = vals[2] ?? t
  const l = vals[3] ?? r
  return { top: t, right: r, bottom: b, left: l }
}

const toShorthand = (t: string, r: string, b: string, l: string) => {
  if (t === r && r === b && b === l) return t
  if (t === b && r === l) return `${t} ${r}`
  if (r === l) return `${t} ${r} ${b}`
  return `${t} ${r} ${b} ${l}`
}

export default function CssShorthandTool() {
  const [input, setInput] = useState('margin: 10px 20px\npadding: 8px 0 12px\nborder-radius: 6px 12px 6px 12px')
  const [mode, setMode] = useState<'expand' | 'collapse'>('expand')
  const toast = useToast()

  const result = useMemo(() => {
    const lines: string[] = []
    let parsed = 0
    let skipped = 0
    const rows: { name: string; short: string; sides: Record<string, string> }[] = []
    for (const raw of input.split('\n')) {
      const line = raw.trim().replace(/;$/, '')
      if (!line) continue
      const m = /^([a-z-]+)\s*:\s*(.+)$/i.exec(line)
      if (!m) {
        skipped++
        continue
      }
      const prop = m[1].toLowerCase()
      const value = m[2].trim()
      const base = prop.replace(/-(top|right|bottom|left)$/, '')
      if (mode === 'expand') {
        if (!SHORTHANDS.includes(base) && base !== 'border-radius' && !/^(margin|padding|inset|border-radius)$/.test(base)) {
          skipped++
          continue
        }
        const four = toFour(splitValues(value))
        const isRadius = base === 'border-radius'
        const names = isRadius
          ? ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius']
          : SIDES.map(s => `${base}-${s}`)
        const vals = [four.top, four.right, four.bottom, four.left]
        names.forEach((n, i) => lines.push(`${n}: ${vals[i]};`))
        rows.push({ name: base, short: value, sides: four })
        parsed++
      } else {
        const side = /-(top|right|bottom|left)$/.test(prop) ? prop.replace(/^.*-/, '') : ''
        if (!side) {
          skipped++
          continue
        }
        const group = prop.replace(/-(top|right|bottom|left)$/, '')
        const existing = rows.find(r => r.name === group)
        if (existing) existing.sides[side] = value
        else rows.push({ name: group, short: '', sides: { ...{ top: '', right: '', bottom: '', left: '' }, [side]: value } })
        parsed++
      }
    }
    if (mode === 'collapse') {
      for (const r of rows) {
        const filled = { ...r.sides }
        const base = filled.top || filled.right || filled.bottom || filled.left || '0'
        for (const s of SIDES) if (!filled[s]) filled[s] = base
        r.short = toShorthand(filled.top, filled.right, filled.bottom, filled.left)
        lines.push(`${r.name}: ${r.short};`)
      }
    }
    return { text: lines.join('\n'), parsed, skipped, rows }
  }, [input, mode])

  return (
    <ToolLayout title="CSS 简写展开" description="margin / padding / inset / border-radius 的简写与四条长写互转，自动压缩成最短写法。">
      <Panel title="方向">
        <Segmented
          value={mode}
          onChange={v => setMode(v as 'expand' | 'collapse')}
          options={[
            { value: 'expand', label: '简写 → 展开' },
            { value: 'collapse', label: '展开 → 简写' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <span className="faint">
            {mode === 'expand' ? '输入如 margin: 10px 20px' : '输入如 margin-top: 10px（同一组的多行会自动合并）'}
          </span>
        </div>
      </Panel>

      <Panel title="CSS 片段">
        <Field label="每行一条声明" hint="分号可选，未识别的属性会被跳过并计数">
          <TextBox value={input} onChange={setInput} rows={8} />
        </Field>
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">处理 {result.parsed} 条</span>
          <span className="chip mono">跳过 {result.skipped} 条</span>
          <span className="chip mono">{result.text.split('\n').filter(Boolean).length} 行输出</span>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.text} rows={12} />
      </Panel>

      <Panel title="简写规则">
        <table className="data-table">
          <thead><tr><th>写法</th><th>含义</th></tr></thead>
          <tbody>
            <tr><td className="mono">margin: a</td><td className="faint">四边都是 a</td></tr>
            <tr><td className="mono">margin: a b</td><td className="faint">上下 a，左右 b</td></tr>
            <tr><td className="mono">margin: a b c</td><td className="faint">上 a，左右 b，下 c</td></tr>
            <tr><td className="mono">margin: a b c d</td><td className="faint">上 右 下 左（顺时针）</td></tr>
            <tr><td className="mono">border-radius: a b c d</td><td className="faint">左上 右上 右下 左下</td></tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>展开时按 CSS 规范补齐：2 值时上下取第一个、左右取第二个，3 值时左右取第二个。</li>
          <li>反向压缩会挑最短等价写法，`10px 10px 10px 10px` 压成 `10px`，`10px 20px 10px 20px` 压成 `10px 20px`。</li>
          <li>border-radius 的斜杠语法（椭圆圆角）暂不处理，会原样跳过。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
