import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `面粉 500g
水 325g
盐 10g
酵母 5g
橄榄油 15g`

interface Row {
  name: string
  amount: number
  unit: string
  scaled: number
  percent: number | null
  volume: string
}

function parseLine(line: string) {
  const match = line.match(/^(.+?)[\s:：]+([\d.]+)\s*([a-zA-Z克毫升个枚片勺杯包袋瓣根张]*)$/)
  if (!match) return null
  const amount = Number(match[2])
  if (!Number.isFinite(amount)) return null
  return { name: match[1].trim(), amount, unit: match[3] || 'g' }
}

/** 常见食材的密度（g/ml），用于勺杯换算 */
const DENSITY: Array<[RegExp, number]> = [
  [/面粉|面粉|低筋|高筋|bread|flour/i, 0.53],
  [/糖/, 0.85],
  [/盐/, 1.2],
  [/牛奶|水|milk|water/, 1],
  [/油|oil/, 0.92],
  [/蜂蜜|糖浆/, 1.4],
  [/酵母/, 0.6],
  [/可可/, 0.45],
]

const densityOf = (name: string) => DENSITY.find(([pattern]) => pattern.test(name))?.[1] ?? 0.8

export default function RecipeScaleTool() {
  const toast = useToast()
  const [text, setText] = useState(SAMPLE)
  const [baseServings, setBaseServings] = useState('4')
  const [targetServings, setTargetServings] = useState('6')

  const rows = useMemo<Row[]>(() => {
    const factor = Math.max(0.1, Math.min(50, (Number(targetServings) || 1) / Math.max(0.1, Number(baseServings) || 1)))
    const parsed = text
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map(parseLine)
      .filter((item): item is { name: string; amount: number; unit: string } => item !== null)
    const flour = parsed.find(item => /面粉|flour/i.test(item.name))
    const base = flour ? flour.amount : parsed.reduce((max, item) => Math.max(max, item.amount), 0)
    return parsed.map(item => {
      const scaled = item.amount * factor
      const density = densityOf(item.name)
      const ml = scaled / density
      const tbsp = ml / 15
      const tsp = ml / 5
      const cup = ml / 240
      const volume =
        item.unit === 'g' || item.unit === '' || item.unit === '克'
          ? `${ml.toFixed(0)} ml${ml >= 240 ? ` ≈ ${cup.toFixed(2)} 杯` : tbsp >= 1 ? ` ≈ ${tbsp.toFixed(1)} 大勺` : ` ≈ ${tsp.toFixed(1)} 小勺`}`
          : '—'
      return {
        name: item.name,
        amount: item.amount,
        unit: item.unit,
        scaled,
        percent: base > 0 ? (item.amount / base) * 100 : null,
        volume,
      }
    })
  }, [text, baseServings, targetServings])

  const factor = useMemo(() => {
    const from = Math.max(0.1, Number(baseServings) || 1)
    const to = Math.max(0.1, Number(targetServings) || 1)
    return to / from
  }, [baseServings, targetServings])

  const scaledList = useMemo(
    () => rows.map(row => `${row.name} ${row.scaled.toFixed(row.scaled < 10 ? 1 : 0)}${row.unit}`).join('\n'),
    [rows]
  )

  return (
    <ToolLayout
      title="食谱份量换算"
      description="配料表按份数等比缩放，顺带把克重换成勺杯体积，面包配方还能看烘焙百分比"
    >
      <Panel title="份数">
        <div className="grid2">
          <Field label="原配方份数">
            <Input value={baseServings} onChange={setBaseServings} type="number" min={0.5} step={0.5} />
          </Field>
          <Field label="想做份数">
            <Input value={targetServings} onChange={setTargetServings} type="number" min={0.5} step={0.5} />
          </Field>
        </div>
        <div className="faint" style={{ fontSize: 13 }}>
          缩放系数 ×{factor.toFixed(2)}
        </div>
      </Panel>

      <Panel title="配料表">
        <Field label="每行一种：名称 + 数量 + 单位" hint="例如「面粉 500g」「鸡蛋 2个」，单位可省略">
          <TextBox value={text} onChange={setText} rows={8} />
        </Field>
      </Panel>

      <Panel title="换算结果" action={<span className="chip">{rows.length} 种配料</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>配料</th>
              <th>原量</th>
              <th>换算后</th>
              <th>约合体积</th>
              <th>烘焙百分比</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td className="mono faint">
                  {row.amount}
                  {row.unit}
                </td>
                <td className="mono">
                  {row.scaled.toFixed(row.scaled < 10 ? 1 : 0)}
                  {row.unit}
                </td>
                <td className="faint" style={{ fontSize: 12 }}>
                  {row.volume}
                </td>
                <td className="mono">
                  {row.percent === null ? '—' : row.percent.toFixed(1) + '%'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="可直接用的配料表">
        <ResultBox value={scaledList} rows={8} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(scaledList)
              toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制配料表
          </Button>
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>烘焙百分比以面粉总重为 100%，其他配料都相对它计算，这样换总粉量时配方比例不变。</li>
          <li>体积换算是按常见密度估算（面粉 0.53、糖 0.85、油 0.92 g/ml），压实程度与颗粒粗细会带来 10% 以上误差。</li>
          <li>盐、酵母、泡打粉这类少量配料建议用电子秤，量勺误差在克级上其实很大。</li>
          <li>鸡蛋、洋葱这类「个数」单位无法拆分时，缩放后建议四舍五入再微调液体量。</li>
          <li>烘焙中把配方放大超过 2 倍通常需要降低酵母比例、延长发酵，并不是简单乘系数。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
