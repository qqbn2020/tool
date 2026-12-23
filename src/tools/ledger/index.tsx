import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, Select } from '../../shared/components/Controls'

type Kind = 'out' | 'in'

interface Entry {
  id: number
  date: string
  kind: Kind
  cat: string
  amount: number
  note: string
}

const KEY = 'toolhub-ledger'
const CATS = ['餐饮', '交通', '购物', '居住', '娱乐', '医疗', '教育', '人情', '工资', '其他']

const load = (): Entry[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Entry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function LedgerTool() {
  const [entries, setEntries] = useState<Entry[]>(load)
  const [kind, setKind] = useState<Kind>('out')
  const [cat, setCat] = useState('餐饮')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [filter, setFilter] = useState<'all' | 'in' | 'out'>('all')

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(entries))
    } catch {
      /* 忽略 */
    }
  }, [entries])

  const add = () => {
    const value = Number(amount)
    if (!value || value <= 0) return
    const entry: Entry = { id: Date.now(), date, kind, cat, amount: value, note: note.trim() }
    setEntries((prev) => [entry, ...prev])
    setAmount('')
    setNote('')
  }

  const income = entries.filter((item) => item.kind === 'in').reduce((sum, item) => sum + item.amount, 0)
  const outcome = entries.filter((item) => item.kind === 'out').reduce((sum, item) => sum + item.amount, 0)

  const byCat = useMemo(() => {
    const map = new Map<string, number>()
    entries.filter((item) => item.kind === 'out').forEach((item) => {
      map.set(item.cat, (map.get(item.cat) || 0) + item.amount)
    })
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [entries])

  const shown = entries.filter((item) => filter === 'all' || item.kind === filter)
  const maxCat = byCat.length ? byCat[0][1] : 1

  const exportCsv = () => {
    const rows = [['日期', '类型', '分类', '金额', '备注']]
    entries.forEach((item) => rows.push([item.date, item.kind === 'in' ? '收入' : '支出', item.cat, String(item.amount), item.note]))
    const csv = rows.map((row) => row.map((cell) => '"' + cell.replace(/"/g, '""') + '"').join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = '记账明细.csv'
    link.click()
  }

  return (
    <ToolLayout description="极简记账：收入支出随手记，按分类统计，明细可导出 CSV，数据只存在本机浏览器">
      <Panel title="记一笔">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="日期" inline><Input value={date} onChange={setDate} type="date" ariaLabel="日期" style={{ width: 150 }} /></Field>
          <Segmented value={kind} onChange={(value) => setKind(value)} options={[{ value: 'out', label: '支出' }, { value: 'in', label: '收入' }]} />
          <Field label="分类" inline>
            <Select value={cat} onChange={setCat} options={CATS.map((item) => ({ value: item, label: item }))} ariaLabel="分类" />
          </Field>
          <Field label="金额" inline><Input value={amount} onChange={setAmount} type="number" ariaLabel="金额" style={{ width: 120 }} /></Field>
          <Field label="备注" inline><Input value={note} onChange={setNote} placeholder="可空" ariaLabel="备注" style={{ width: 200 }} /></Field>
          <Button onClick={add}>添加</Button>
        </div>
      </Panel>

      <Panel title="汇总">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <span className="chip">收入 ¥{income.toFixed(2)}</span>
          <span className="chip">支出 ¥{outcome.toFixed(2)}</span>
          <span className="chip">结余 ¥{(income - outcome).toFixed(2)}</span>
          <span className="chip">共 {entries.length} 笔</span>
          <Button variant="ghost" onClick={exportCsv} disabled={entries.length === 0}>导出 CSV</Button>
          <Button variant="ghost" onClick={() => setEntries([])} disabled={entries.length === 0}>清空</Button>
        </div>
        {byCat.length > 0 && (
          <div style={{ marginTop: 16, display: 'grid', gap: 6 }}>
            {byCat.map((item) => (
              <div key={item[0]} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
                <span style={{ width: 52, color: 'var(--text-muted)' }}>{item[0]}</span>
                <div style={{ flex: 1, height: 12, background: 'var(--surface-3)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: (item[1] / maxCat) * 100 + '%', height: '100%', background: 'var(--accent)' }} />
                </div>
                <span className="mono" style={{ width: 90, textAlign: 'right' }}>¥{item[1].toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="明细">
        <div className="row" style={{ gap: 8, marginBottom: 12 }}>
          <Segmented value={filter} onChange={(value) => setFilter(value)} options={[{ value: 'all', label: '全部' }, { value: 'out', label: '支出' }, { value: 'in', label: '收入' }]} />
        </div>
        {shown.length === 0 && <p className="faint" style={{ margin: 0 }}>还没有记录。</p>}
        {shown.length > 0 && (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 110 }}>日期</th>
                <th style={{ width: 70 }}>类型</th>
                <th style={{ width: 80 }}>分类</th>
                <th style={{ width: 110 }}>金额</th>
                <th>备注</th>
                <th style={{ width: 70 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((item) => (
                <tr key={item.id}>
                  <td className="mono">{item.date}</td>
                  <td style={{ color: item.kind === 'in' ? 'var(--success)' : 'var(--danger)' }}>{item.kind === 'in' ? '收入' : '支出'}</td>
                  <td>{item.cat}</td>
                  <td className="mono">{item.kind === 'in' ? '+' : '−'}{item.amount.toFixed(2)}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{item.note || '—'}</td>
                  <td>
                    <button type="button" className="chip" style={{ cursor: 'pointer' }} onClick={() => setEntries((prev) => prev.filter((row) => row.id !== item.id))}>删除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </ToolLayout>
  )
}
