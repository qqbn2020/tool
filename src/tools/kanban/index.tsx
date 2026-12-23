import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

type Col = 'todo' | 'doing' | 'done'

interface Card {
  id: number
  text: string
  col: Col
}

const KEY = 'toolhub-kanban'
const COLS: { key: Col; label: string; tint: string }[] = [
  { key: 'todo', label: '待办', tint: '#e2e8f0' },
  { key: 'doing', label: '进行中', tint: '#dbeafe' },
  { key: 'done', label: '已完成', tint: '#dcfce7' },
]

const load = (): Card[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Card[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function KanbanTool() {
  const [cards, setCards] = useState<Card[]>(load)
  const [draft, setDraft] = useState('')
  const [dragId, setDragId] = useState<number | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(cards))
    } catch {
      /* 忽略 */
    }
  }, [cards])

  const add = () => {
    if (!draft.trim()) return
    setCards((prev) => [...prev, { id: Date.now(), text: draft.trim(), col: 'todo' }])
    setDraft('')
  }

  const drop = (col: Col) => {
    if (dragId === null) return
    setCards((prev) => prev.map((card) => (card.id === dragId ? { ...card, col } : card)))
    setDragId(null)
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = '看板.json'
    link.click()
  }

  return (
    <ToolLayout description="三列看板管理任务：新建卡片、拖动切换状态、就地修改内容，数据自动存在本地">
      <Panel title="新建卡片">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') add() }}
            placeholder="要做什么？回车即可添加"
            aria-label="任务内容"
            style={{ flex: 1, minWidth: 240, padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
          />
          <Button onClick={add}>添加到待办</Button>
          <Button variant="ghost" onClick={exportJson} disabled={cards.length === 0}>导出 JSON</Button>
        </div>
      </Panel>

      <Panel title="任务板">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
          {COLS.map((column) => {
            const list = cards.filter((card) => card.col === column.key)
            return (
              <div
                key={column.key}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => drop(column.key)}
                style={{ background: column.tint, borderRadius: 12, padding: 10, minHeight: 300, border: '1px solid var(--border)' }}
              >
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong style={{ fontSize: 13, color: '#334155' }}>{column.label}</strong>
                  <span style={{ fontSize: 12, color: '#64748b' }}>{list.length}</span>
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  {list.map((card) => (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={() => setDragId(card.id)}
                      style={{ background: '#ffffff', borderRadius: 8, padding: 8, boxShadow: '0 2px 6px rgba(15,23,42,0.08)', cursor: 'grab' }}
                    >
                      <textarea
                        value={card.text}
                        onChange={(event) => setCards((prev) => prev.map((item) => (item.id === card.id ? { ...item, text: event.target.value } : item)))}
                        rows={2}
                        style={{ width: '100%', border: 'none', outline: 'none', resize: 'vertical', fontSize: 13, background: 'transparent', color: '#0f172a', fontFamily: 'inherit' }}
                      />
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                        <button type="button" className="chip" style={{ cursor: 'pointer', fontSize: 11 }} onClick={() => setCards((prev) => prev.filter((item) => item.id !== card.id))}>删除</button>
                      </div>
                    </div>
                  ))}
                  {list.length === 0 && <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '30px 0' }}>拖动卡片到这里</div>}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
    </ToolLayout>
  )
}
