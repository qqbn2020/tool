import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Row {
  id: number
  name: string
  amount: string
  unit: 'g' | 'ml' | 'piece' | '片'
  price: string
  count: string
}

const start: Row[] = [
  { id: 1, name: '小包装 250g', amount: '250', unit: 'g', price: '9.9', count: '1' },
  { id: 2, name: '家庭装 1kg', amount: '1000', unit: 'g', price: '32', count: '1' },
  { id: 3, name: '整箱 5kg', amount: '5000', unit: 'g', price: '139', count: '1' },
]

const UNIT_LABEL: Record<Row['unit'], string> = { g: '克', ml: '毫升', piece: '个', 片: '片' }

export default function UnitPriceTool() {
  const [rows, setRows] = useState<Row[]>(start)
  const [basis, setBasis] = useState('100')
  const toast = useToast()

  const base = Math.max(1, Number(basis) || 100)

  const data = useMemo(() => {
    const list = rows
      .map(row => {
        const amount = Number(row.amount)
        const price = Number(row.price)
        const count = Math.max(1, Number(row.count) || 1)
        if (!Number.isFinite(amount) || !Number.isFinite(price) || amount <= 0 || price <= 0) return null
        const totalAmount = amount * count
        const totalPrice = price
        return {
          id: row.id,
          name: row.name || `第 ${row.id} 项`,
          unit: row.unit,
          totalAmount,
          totalPrice,
          unitPrice: totalPrice / totalAmount,
          perBasis: (totalPrice / totalAmount) * base,
          perPiece: totalPrice / count,
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
    const sorted = [...list].sort((a, b) => a.unitPrice - b.unitPrice)
    const best = sorted[0] ?? null
    const worst = sorted[sorted.length - 1] ?? null
    return { list, best, worst }
  }, [rows, base])

  const text = useMemo(() => {
    if (data.list.length === 0) return '请填入数量与价格'
    const lines: string[] = []
    lines.push(`统一折算到每 ${base} 单位：`)
    lines.push('')
    for (const item of data.list) {
      lines.push(
        `${item.name}：${item.totalAmount}${UNIT_LABEL[item.unit]} / ${item.totalPrice} 元 → 每 ${base}${UNIT_LABEL[item.unit]} ${item.perBasis.toFixed(2)} 元（单个 ${item.perPiece.toFixed(2)} 元）`,
      )
    }
    if (data.best && data.worst && data.best.id !== data.worst.id) {
      lines.push('')
      lines.push(`最便宜：${data.best.name}，每 ${base}${UNIT_LABEL[data.best.unit]} ${data.best.perBasis.toFixed(2)} 元`)
      const gap = ((data.worst.unitPrice / data.best.unitPrice - 1) * 100).toFixed(0)
      lines.push(`最贵的那项贵了约 ${gap}%，买大包装未必划算，看这个数就行。`)
    }
    return lines.join('\n')
  }, [data, base])

  const update = (id: number, patch: Partial<Row>) => {
    setRows(prev => prev.map(row => (row.id === id ? { ...row, ...patch } : row)))
  }

  return (
    <ToolLayout
      title="单价比较"
      description="不同包装的规格单位不统一，很难直接比。把数量和价格填进来，统一折算成每百克、每升或每片的单价并自动排序。"
    >
      <Panel title="统一基准">
        <Field label="折算到">
          <Segmented
            value={basis}
            onChange={setBasis}
            options={[
              { value: '100', label: '每 100' },
              { value: '1000', label: '每 1000' },
            ]}
          />
        </Field>
        <table className="data-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>数量</th>
              <th>单位</th>
              <th>件数</th>
              <th>价格</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <td>
                  <Input value={row.name} onChange={value => update(row.id, { name: value })} placeholder="商品名" ariaLabel={`第 ${row.id} 项名称`} />
                </td>
                <td>
                  <Input value={row.amount} onChange={value => update(row.id, { amount: value })} type="number" ariaLabel={`第 ${row.id} 项数量`} />
                </td>
                <td>
                  <select
                    value={row.unit}
                    onChange={event => update(row.id, { unit: event.target.value as Row['unit'] })}
                    aria-label={`第 ${row.id} 项单位`}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  >
                    <option value="g">克</option>
                    <option value="ml">毫升</option>
                    <option value="piece">个</option>
                    <option value="片">片</option>
                  </select>
                </td>
                <td>
                  <Input value={row.count} onChange={value => update(row.id, { count: value })} type="number" min={1} ariaLabel={`第 ${row.id} 项件数`} />
                </td>
                <td>
                  <Input value={row.price} onChange={value => update(row.id, { price: value })} type="number" ariaLabel={`第 ${row.id} 项价格`} />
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
            onClick={() => setRows(prev => [...prev, { id: Math.max(...prev.map(item => item.id)) + 1, name: '', amount: '', unit: 'g', price: '', count: '1' }])}
          >
            添加一项
          </Button>
        </div>
      </Panel>

      {data.list.length > 0 && (
        <Panel title="排序（由便宜到贵）">
          <table className="data-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>总量</th>
                <th>总价</th>
                <th>每 {base} 单位</th>
                <th>单个</th>
              </tr>
            </thead>
            <tbody>
              {[...data.list].sort((a, b) => a.unitPrice - b.unitPrice).map(item => (
                <tr key={item.id} style={{ background: data.best?.id === item.id ? 'color-mix(in srgb, var(--success) 14%, transparent)' : undefined }}>
                  <td>{item.name}</td>
                  <td className="mono">{item.totalAmount} {UNIT_LABEL[item.unit]}</td>
                  <td className="mono">{item.totalPrice} 元</td>
                  <td className="mono">{item.perBasis.toFixed(2)} 元</td>
                  <td className="mono">{item.perPiece.toFixed(2)} 元</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="结论"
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
    </ToolLayout>
  )
}
