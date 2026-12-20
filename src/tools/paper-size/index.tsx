import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const BASE: Record<string, { w: number; h: number }> = {
  A0: { w: 841, h: 1189 },
  B0: { w: 1000, h: 1414 },
  C0: { w: 917, h: 1297 },
}

const sizes = (() => {
  const list: { name: string; w: number; h: number }[] = []
  for (const series of ['A', 'B', 'C']) {
    const base = BASE[`${series}0`]
    let w = base.w
    let h = base.h
    for (let index = 0; index <= 10; index++) {
      list.push({ name: `${series}${index}`, w: Math.round(w), h: Math.round(h) })
      const next = w
      w = h / 2
      h = next
    }
  }
  return list
})()

const px = (mm: number, dpi: number): number => Math.round((mm / 25.4) * dpi)

export default function PaperSizeTool() {
  const [dpi, setDpi] = useState('300')
  const [query, setQuery] = useState('')

  const rows = useMemo(() => {
    const d = Math.max(1, Number(dpi) || 300)
    const keyword = query.trim().toUpperCase()
    return sizes
      .filter((item) => !keyword || item.name.startsWith(keyword))
      .map((item) => ({ ...item, wPx: px(item.w, d), hPx: px(item.h, d), cm: `${(item.w / 10).toFixed(1)} × ${(item.h / 10).toFixed(1)}` }))
  }, [dpi, query])

  return (
    <ToolLayout title="纸张尺寸换算" description="A4 是 210×297mm，300dpi 下要 2480×3508 像素——画布尺寸照这个填">
      <Panel title="参数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="分辨率 DPI" inline hint="印刷 300、屏幕 96、快印 150">
            <Input value={dpi} onChange={setDpi} type="number" min={1} ariaLabel="DPI" />
          </Field>
          <Field label="筛选系列" inline hint="填 A / B / C 或留空">
            <Input value={query} onChange={setQuery} placeholder="A" ariaLabel="筛选" />
          </Field>
          <span className="faint mono">{rows.length} 个规格</span>
        </div>
      </Panel>

      <Panel title="尺寸表">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 80 }}>规格</th>
              <th>毫米（宽 × 高）</th>
              <th>厘米</th>
              <th>像素（{dpi || 300} dpi）</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td className="mono">{row.name}</td>
                <td className="mono">{row.w} × {row.h} mm</td>
                <td className="mono faint">{row.cm} cm</td>
                <td className="mono">{row.wPx} × {row.hPx}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          每降一级规格，长边减半、面积减半（ISO 216 的 √2 比例）。C 系列是信封，装 A 系列刚好；
          国内印刷的「开本」与 A 系列不完全等价，A4 俗称 16 开但实际略大。
        </p>
      </Panel>
    </ToolLayout>
  )
}
