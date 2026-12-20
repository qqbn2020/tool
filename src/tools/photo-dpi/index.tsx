import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox } from '../../shared/components/Controls'

const PAPER = [
  { name: '证件照 1 寸', w: 25, h: 35 },
  { name: '证件照 2 寸', w: 35, h: 49 },
  { name: '3R（5 寸）', w: 89, h: 127 },
  { name: '4R（6 寸）', w: 102, h: 152 },
  { name: '5R（7 寸）', w: 127, h: 178 },
  { name: '6R（8 寸）', w: 152, h: 203 },
  { name: 'A4', w: 210, h: 297 },
]

export default function PhotoDpiTool() {
  const [widthPx, setWidthPx] = useState('3000')
  const [heightPx, setHeightPx] = useState('2000')
  const [dpi, setDpi] = useState('300')
  const [paper, setPaper] = useState('4R（6 寸）')

  const out = useMemo(() => {
    const w = Math.max(1, Number(widthPx) || 1)
    const h = Math.max(1, Number(heightPx) || 1)
    const d = Math.max(36, Number(dpi) || 300)
    const inchW = w / d
    const inchH = h / d
    const cmW = inchW * 2.54
    const cmH = inchH * 2.54
    const mp = (w * h) / 1e6
    const target = PAPER.find((item) => item.name === paper) ?? PAPER[3]
    const neededW = Math.round((target.w / 25.4) * d)
    const neededH = Math.round((target.h / 25.4) * d)
    const coverW = cmW * 10 >= target.w && cmH * 10 >= target.h
    const ratioImg = w / h
    const ratioPaper = target.w / target.h
    return {
      cmW,
      cmH,
      inchW,
      inchH,
      mp,
      neededW,
      neededH,
      coverW,
      target,
      ratioImg,
      ratioPaper,
      ratioOk: Math.abs(ratioImg - ratioPaper) / ratioPaper < 0.02,
      effectiveDpi: Math.min(w / (target.w / 25.4), h / (target.h / 25.4)),
    }
  }, [widthPx, heightPx, dpi, paper])

  return (
    <ToolLayout title="像素与打印尺寸" description="图片放大会不会糊？3000×2000 打 6 寸够不够？按 DPI 一算就清楚">
      <Panel title="参数">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="宽（像素）" inline>
            <Input value={widthPx} onChange={setWidthPx} type="number" min={1} ariaLabel="宽" style={{ width: 120 }} />
          </Field>
          <Field label="高（像素）" inline>
            <Input value={heightPx} onChange={setHeightPx} type="number" min={1} ariaLabel="高" style={{ width: 120 }} />
          </Field>
          <Field label="打印分辨率（DPI）" inline hint="冲印 300，海报 150，屏幕 72/96">
            <Input value={dpi} onChange={setDpi} type="number" min={36} max={1200} step={10} ariaLabel="DPI" style={{ width: 120 }} />
          </Field>
        </div>
      </Panel>

      <Panel title="换算结果">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 180 }}>像素</td>
              <td className="mono">{widthPx} × {heightPx}（{out.mp.toFixed(1)} MP）</td>
            </tr>
            <tr>
              <td>打印尺寸（cm）</td>
              <td className="mono" style={{ fontWeight: 600, color: 'var(--accent)' }}>{out.cmW.toFixed(2)} × {out.cmH.toFixed(2)} cm</td>
            </tr>
            <tr>
              <td>打印尺寸（inch）</td>
              <td className="mono">{out.inchW.toFixed(2)} × {out.inchH.toFixed(2)} in</td>
            </tr>
            <tr>
              <td>长宽比</td>
              <td className="mono">{out.ratioImg.toFixed(3)} : 1（{out.ratioImg > 1 ? `${out.ratioImg.toFixed(2)}:1 横幅` : `1:${(1 / out.ratioImg).toFixed(2)} 竖幅`}）</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="冲印够不够清晰">
        <Field label="目标相纸" hint="按上面 DPI 计算该相纸需要的像素">
          <select
            value={paper}
            onChange={(event) => setPaper(event.target.value)}
            aria-label="相纸"
            style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--border)' }}
          >
            {PAPER.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name}（{item.w} × {item.h} mm）
              </option>
            ))}
          </select>
        </Field>
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 180 }}>目标纸尺寸</td>
              <td className="mono">{out.target.w} × {out.target.h} mm</td>
            </tr>
            <tr>
              <td>需要的像素</td>
              <td className="mono">{out.neededW} × {out.neededH}（{((out.neededW * out.neededH) / 1e6).toFixed(1)} MP）</td>
            </tr>
            <tr>
              <td>当前图实际 DPI</td>
              <td className="mono" style={{ color: out.effectiveDpi >= Number(dpi) * 0.95 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                {out.effectiveDpi.toFixed(0)} DPI
              </td>
            </tr>
            <tr>
              <td>结论</td>
              <td>
                {out.coverW ? '尺寸足够，可满版冲印' : '尺寸不足，需放大或缩小相纸'}
                {out.ratioOk ? '；长宽比匹配，无需裁切' : '；长宽比不匹配，会被裁切或留白'}
              </td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="常见规格需要多少像素（300 DPI）">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 160 }}>规格</th>
              <th style={{ width: 160 }}>毫米</th>
              <th style={{ width: 160 }}>像素（300 DPI）</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            {PAPER.map((item) => (
              <tr key={item.name}>
                <td>{item.name}</td>
                <td className="mono">{item.w} × {item.h}</td>
                <td className="mono">{Math.round((item.w / 25.4) * 300)} × {Math.round((item.h / 25.4) * 300)}</td>
                <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {item.name.includes('证件') ? '严格按官方尺寸，人脸占比有要求' : item.name === 'A4' ? 'A4 满版 2480×3508，常见于简历与海报' : '相纸按英寸命名，实际尺寸略有差异'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ResultBox
          rows={4}
          value={`像素 = DPI × 英寸
可打印 cm = 像素 ÷ DPI × 2.54
需要像素 = 纸宽(mm) ÷ 25.4 × DPI

300 DPI 是冲印的安全线；150 DPI 看海报 1 米外够用；
屏幕图片只需要 72–96 DPI，无需按 300 存图。`}
        />
      </Panel>
    </ToolLayout>
  )
}
