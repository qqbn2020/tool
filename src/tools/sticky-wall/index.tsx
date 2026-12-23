import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button } from '../../shared/components/Controls'

interface Note {
  id: number
  text: string
  color: string
  x: number
  y: number
}

const KEY = 'toolhub-sticky-wall'
const COLORS = ['#fff7c2', '#ffe0e6', '#dcf3ff', '#e2ffe4', '#f0e4ff', '#ffe6c7']

const load = (): Note[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Note[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function StickyWallTool() {
  const [notes, setNotes] = useState<Note[]>(load)
  const draggingRef = useRef<{ id: number; dx: number; dy: number } | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(notes))
    } catch {
      /* 忽略 */
    }
  }, [notes])

  const add = () => {
    const note: Note = {
      id: Date.now(),
      text: '新便签',
      color: COLORS[notes.length % COLORS.length],
      x: 40 + Math.round(Math.random() * 260),
      y: 30 + Math.round(Math.random() * 180),
    }
    setNotes((prev) => [...prev, note])
  }

  const update = (id: number, patch: Partial<Note>) => {
    setNotes((prev) => prev.map((note) => (note.id === id ? { ...note, ...patch } : note)))
  }

  const down = (event: React.PointerEvent<HTMLDivElement>, note: Note) => {
    const board = boardRef.current
    if (!board) return
    const rect = board.getBoundingClientRect()
    draggingRef.current = { id: note.id, dx: event.clientX - rect.left - note.x, dy: event.clientY - rect.top - note.y }
    ;(event.target as HTMLElement).setPointerCapture(event.pointerId)
  }

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current
    const board = boardRef.current
    if (!drag || !board) return
    const rect = board.getBoundingClientRect()
    update(drag.id, {
      x: Math.max(0, Math.min(rect.width - 200, event.clientX - rect.left - drag.dx)),
      y: Math.max(0, Math.min(rect.height - 120, event.clientY - rect.top - drag.dy)),
    })
  }

  const up = () => {
    draggingRef.current = null
  }

  return (
    <ToolLayout description="一块可以随意拖动的便签墙：随手记想法、待办与灵感，颜色区分，内容自动保存在本地">
      <Panel title="便签墙">
        <div className="row" style={{ gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
          <Button onClick={add}>添加便签</Button>
          <Button variant="ghost" onClick={() => setNotes([])} disabled={notes.length === 0}>全部清空</Button>
          <span className="chip">{notes.length} 张便签</span>
          <span className="faint" style={{ fontSize: 12.5 }}>拖动便签移动位置，直接点文字就能改</span>
        </div>
        <div
          ref={boardRef}
          onPointerMove={move}
          onPointerUp={up}
          style={{
            position: 'relative',
            height: 520,
            borderRadius: 12,
            border: '1px dashed var(--border)',
            background: 'repeating-linear-gradient(45deg, var(--surface-2) 0 12px, var(--surface) 12px 24px)',
            overflow: 'hidden',
          }}
        >
          {notes.map((note) => (
            <div
              key={note.id}
              onPointerDown={(event) => down(event, note)}
              style={{
                position: 'absolute',
                left: note.x,
                top: note.y,
                width: 200,
                minHeight: 120,
                background: note.color,
                borderRadius: 8,
                boxShadow: '0 8px 18px rgba(15, 23, 42, 0.16)',
                padding: 10,
                cursor: 'grab',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <textarea
                value={note.text}
                onChange={(event) => update(note.id, { text: event.target.value })}
                style={{
                  flex: 1,
                  minHeight: 78,
                  border: 'none',
                  background: 'transparent',
                  resize: 'none',
                  outline: 'none',
                  color: '#3f3f46',
                  fontSize: 13.5,
                  lineHeight: 1.6,
                  fontFamily: 'inherit',
                }}
              />
              <div className="row" style={{ gap: 4, justifyContent: 'space-between' }}>
                <div className="row" style={{ gap: 4 }}>
                  {COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => update(note.id, { color })}
                      aria-label={'颜色 ' + color}
                      style={{ width: 14, height: 14, borderRadius: 4, background: color, border: '1px solid rgba(0,0,0,0.15)', cursor: 'pointer' }}
                    />
                  ))}
                </div>
                <button type="button" className="chip" style={{ cursor: 'pointer', padding: '1px 7px', fontSize: 11 }} onClick={() => setNotes((prev) => prev.filter((item) => item.id !== note.id))}>删除</button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </ToolLayout>
  )
}
