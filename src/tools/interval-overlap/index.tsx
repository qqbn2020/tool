import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const toMinutes = (s: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim())
  if (!m) return NaN
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return NaN
  return h * 60 + min
}

const fmtDur = (mins: number) => {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h > 0 && m > 0) return `${h} 小时 ${m} 分`
  if (h > 0) return `${h} 小时`
  return `${m} 分`
}

interface Row {
  name: string
  start: string
  end: string
}

export default function IntervalOverlapTool() {
  const [rows, setRows] = useState<Row[]>([
    { name: '会议 A', start: '09:00', end: '10:30' },
    { name: '会议 B', start: '10:00', end: '11:00' },
    { name: '会议 C', start: '13:00', end: '14:00' },
  ])
  const toast = useToast()

  const parsed = useMemo(
    () =>
      rows.map((r, i) => {
        const s = toMinutes(r.start)
        const e = toMinutes(r.end)
        return { ...r, idx: i, s, e, valid: Number.isFinite(s) && Number.isFinite(e) && e > s }
      }),
    [rows]
  )

  const conflicts = useMemo(() => {
    const out: { a: string; b: string; from: number; to: number }[] = []
    const valid = parsed.filter(p => p.valid)
    for (let i = 0; i < valid.length; i++) {
      for (let j = i + 1; j < valid.length; j++) {
        const x = valid[i]
        const y = valid[j]
        const from = Math.max(x.s, y.s)
        const to = Math.min(x.e, y.e)
        if (to > from) out.push({ a: x.name || `第 ${x.idx + 1} 行`, b: y.name || `第 ${y.idx + 1} 行`, from, to })
      }
    }
    return out
  }, [parsed])

  const total = useMemo(() => {
    const valid = parsed.filter(p => p.valid)
    return valid.reduce((a, b) => a + (b.e - b.s), 0)
  }, [parsed])

  const unionMinutes = useMemo(() => {
    const valid = parsed.filter(p => p.valid).sort((a, b) => a.s - b.s)
    if (!valid.length) return 0
    let sum = 0
    let curS = valid[0].s
    let curE = valid[0].e
    for (const v of valid.slice(1)) {
      if (v.s > curE) {
        sum += curE - curS
        curS = v.s
        curE = v.e
      } else {
        curE = Math.max(curE, v.e)
      }
    }
    return sum + (curE - curS)
  }, [parsed])

  const text = useMemo(() => {
    const lines: string[] = []
    const bad = parsed.filter(p => !p.valid)
    if (bad.length) lines.push(`有 ${bad.length} 行时间无效（需 HH:MM 且结束晚于开始）`)
    lines.push(`共 ${parsed.filter(p => p.valid).length} 个有效时间段`)
    lines.push(`总时长（含重复）：${fmtDur(total)}`)
    lines.push(`去重后占用：${fmtDur(unionMinutes)}`)
    lines.push(`冲突多余时长：${fmtDur(total - unionMinutes)}`)
    lines.push('')
    if (!conflicts.length) {
      lines.push('✓ 没有时间冲突')
    } else {
      lines.push(`发现 ${conflicts.length} 处冲突：`)
      for (const c of conflicts) {
        lines.push(`  ${c.a} ↔ ${c.b}\t重叠 ${String(Math.floor(c.from / 60)).padStart(2, '0')}:${String(c.from % 60).padStart(2, '0')} – ${String(Math.floor(c.to / 60)).padStart(2, '0')}:${String(c.to % 60).padStart(2, '0')}\t${fmtDur(c.to - c.from)}`)
      }
    }
    return lines.join('\n')
  }, [parsed, conflicts, total, unionMinutes])

  const update = (i: number, key: keyof Row, value: string) =>
    setRows(prev => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)))

  return (
    <ToolLayout title="时间段重叠检测" description="比较多个时间段的起止时间，找出两两重叠的部分与冲突总时长。">
      <Panel
        title="时间段"
        action={
          <Button variant="ghost" onClick={() => setRows(prev => [...prev, { name: '', start: '15:00', end: '16:00' }])}>
            添加一行
          </Button>
        }
      >
        <div className="stack">
          {rows.map((r, i) => (
            <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <input
                value={r.name}
                onChange={e => update(i, 'name', e.target.value)}
                placeholder="名称"
                aria-label={`名称 ${i + 1}`}
                style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 160 }}
              />
              <input
                value={r.start}
                onChange={e => update(i, 'start', e.target.value)}
                placeholder="09:00"
                aria-label={`开始 ${i + 1}`}
                style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 100 }}
              />
              <span className="faint">→</span>
              <input
                value={r.end}
                onChange={e => update(i, 'end', e.target.value)}
                placeholder="10:00"
                aria-label={`结束 ${i + 1}`}
                style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)', width: 100 }}
              />
              {!parsed[i]?.valid && <span className="chip">时间无效</span>}
              <Button variant="ghost" onClick={() => setRows(prev => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))}>
                删除
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className={conflicts.length ? 'chip' : 'chip chip-ok'}>
            {conflicts.length ? `${conflicts.length} 处冲突` : '无冲突'}
          </span>
          <span className="chip mono">总时长 {fmtDur(total)}</span>
          <span className="chip mono">去重 {fmtDur(unionMinutes)}</span>
        </div>
      </Panel>

      {conflicts.length > 0 && (
        <Panel title="冲突明细">
          <table className="data-table">
            <thead><tr><th>A</th><th>B</th><th>重叠区间</th><th>重叠时长</th></tr></thead>
            <tbody>
              {conflicts.map((c, i) => (
                <tr key={i}>
                  <td>{c.a}</td>
                  <td>{c.b}</td>
                  <td className="mono">
                    {String(Math.floor(c.from / 60)).padStart(2, '0')}:{String(c.from % 60).padStart(2, '0')} – {String(Math.floor(c.to / 60)).padStart(2, '0')}:{String(c.to % 60).padStart(2, '0')}
                  </td>
                  <td className="mono">{fmtDur(c.to - c.from)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="文本结果"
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>按自然日内的 HH:MM 比较，跨零点的时间段（如 23:00–01:00）请拆成两段填写。</li>
          <li>首尾正好衔接（10:00 结束、10:00 开始）不算冲突，这是会议排程的通用约定。</li>
          <li>「去重后占用」把重叠部分合并计算，用来判断一天到底被占了多少时间。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
