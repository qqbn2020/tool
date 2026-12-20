import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Row {
  id: number
  size: string
  price: string
  unit: 'in' | 'cm'
}

const start: Row[] = [
  { id: 1, size: '7', price: '39', unit: 'in' },
  { id: 2, size: '9', price: '69', unit: 'in' },
  { id: 3, size: '12', price: '109', unit: 'in' },
]

export default function PizzaSizeTool() {
  const [rows, setRows] = useState<Row[]>(start)
  const [unit, setUnit] = useState<'in' | 'cm'>('in')
  const toast = useToast()

  const data = useMemo(() => {
    const list = rows
      .map(row => {
        const size = Number(row.size)
        const price = Number(row.price)
        if (!Number.isFinite(size) || !Number.isFinite(price) || size <= 0 || price <= 0) return null
        const diameterCm = row.unit === 'in' ? size * 2.54 : size
        const radius = diameterCm / 2
        const area = Math.PI * radius * radius
        return {
          id: row.id,
          label: `${row.size}${row.unit === 'in' ? '"' : ' cm'}`,
          diameterCm,
          area,
          price,
          perCm2: price / area,
          pricePer100: (price / area) * 100,
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
    if (list.length === 0) return { list, best: null, worst: null }
    const sorted = [...list].sort((a, b) => a.perCm2 - b.perCm2)
    return { list, best: sorted[0], worst: sorted[sorted.length - 1] }
  }, [rows])

  const text = useMemo(() => {
    if (data.list.length === 0) return '请输入尺寸与价格'
    const lines: string[] = []
    lines.push('尺寸      直径(cm)   面积(cm²)   价格     每 100cm²')
    for (const item of data.list) {
      lines.push(
        `${item.label.padEnd(9)} ${item.diameterCm.toFixed(1).padStart(8)} ${item.area.toFixed(0).padStart(11)} ${String(item.price).padStart(8)} ${item.pricePer100.toFixed(2).padStart(11)}`,
      )
    }
    if (data.best && data.worst && data.best.id !== data.worst.id) {
      const gap = ((data.worst.perCm2 / data.best.perCm2 - 1) * 100).toFixed(0)
      lines.push('')
      lines.push(`最划算：${data.best.label}（每 100cm² ${data.best.pricePer100.toFixed(2)} 元）`)
      lines.push(`最不划算：${data.worst.label}，同面积下多花约 ${gap}%`)
    }
    return lines.join('\n')
  }, [data])

  const update = (id: number, patch: Partial<Row>) => {
    setRows(prev => prev.map(row => (row.id === id ? { ...row, ...patch } : row)))
  }

  return (
    <ToolLayout
      title="披萨尺寸性价比"
      description="披萨按直径卖，面积却按直径的平方增长：12 寸并不是 9 寸的 1.33 倍，而是约 1.78 倍。把尺寸和价格填进来，直接看每平方厘米谁更便宜。"
    >
      <Panel title="规格">
        <Field label="尺寸单位">
          <Segmented
            value={unit}
            onChange={value => {
              const next = value as 'in' | 'cm'
              setUnit(next)
              setRows(prev => prev.map(row => ({ ...row, unit: next })))
            }}
            options={[
              { value: 'in', label: '英寸' },
              { value: 'cm', label: '厘米' },
            ]}
          />
        </Field>
        <table className="data-table">
          <thead>
            <tr>
              <th>直径</th>
              <th>价格（元）</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <td>
                  <Input
                    value={row.size}
                    onChange={value => update(row.id, { size: value })}
                    type="number"
                    ariaLabel={`第 ${row.id} 行直径`}
                  />
                </td>
                <td>
                  <Input
                    value={row.price}
                    onChange={value => update(row.id, { price: value })}
                    type="number"
                    ariaLabel={`第 ${row.id} 行价格`}
                  />
                </td>
                <td>
                  <Button
                    variant="ghost"
                    onClick={() => setRows(prev => (prev.length > 2 ? prev.filter(item => item.id !== row.id) : prev))}
                    disabled={rows.length <= 2}
                  >
                    删除
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12 }}>
          <Button
            variant="ghost"
            onClick={() => setRows(prev => [...prev, { id: Math.max(...prev.map(item => item.id)) + 1, size: '', price: '', unit }])}
          >
            添加一行
          </Button>
        </div>
      </Panel>

      {data.list.length > 0 && (
        <Panel title="对比">
          <table className="data-table">
            <thead>
              <tr>
                <th>尺寸</th>
                <th>直径 (cm)</th>
                <th>面积 (cm²)</th>
                <th>价格</th>
                <th>每 100 cm²</th>
              </tr>
            </thead>
            <tbody>
              {data.list.map(item => (
                <tr key={item.id} style={{ background: data.best?.id === item.id ? 'color-mix(in srgb, var(--success) 14%, transparent)' : undefined }}>
                  <td className="mono">{item.label}</td>
                  <td className="mono">{item.diameterCm.toFixed(1)}</td>
                  <td className="mono">{item.area.toFixed(0)}</td>
                  <td className="mono">{item.price}</td>
                  <td className="mono">{item.pricePer100.toFixed(2)} 元</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.best && data.worst && data.best.id !== data.worst.id && (
            <div className="faint" style={{ marginTop: 10 }}>
              最划算 {data.best.label}，最不划算 {data.worst.label}，同面积下多花约
              {' '}{((data.worst.perCm2 / data.best.perCm2 - 1) * 100).toFixed(0)}%
            </div>
          )}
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
        <ResultBox value={text} rows={10} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>面积 = π × (直径 / 2)²，所以直径翻倍，面积是四倍，不是两倍。</li>
          <li>这里只比面积，不算饼边厚度、芝士量与配送费；厚底店的「寸」有时指烤盘外径。</li>
          <li>同价位两家店差 15% 以上就值得换一家了。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
