import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const pad = (n: number) => String(n).padStart(2, '0')

const addMinutes = (base: string, offset: number) => {
  const [h, m] = base.split(':').map(Number)
  const total = (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0) + offset
  const day = Math.floor(total / 1440)
  const rest = ((total % 1440) + 1440) % 1440
  return `${day > 0 ? '次日 ' : ''}${pad(Math.floor(rest / 60))}:${pad(rest % 60)}`
}

export default function MeetingAgendaTool() {
  const [start, setStart] = useState('09:30')
  const [items, setItems] = useState('项目进展同步, 15\n风险与阻塞, 10\n资源协调, 10\n下一步行动, 5')
  const [buffer, setBuffer] = useState('2')
  const toast = useToast()

  const result = useMemo(() => {
    if (!/^\d{1,2}:\d{2}$/.test(start)) return { ok: false as const, error: '开始时间格式应为 HH:MM' }
    const lines = items.split('\n').map(l => l.trim()).filter(Boolean)
    if (lines.length === 0) return { ok: false as const, error: '请至少填写一个议题' }
    const gap = Math.max(0, Number(buffer) || 0)
    const parsed: Array<{ name: string; minutes: number; begin: string; end: string }> = []
    let offset = 0
    for (const line of lines) {
      const parts = line.split(/[,，\t]/).map(s => s.trim())
      const name = parts[0]
      const minutes = Number(parts[1] ?? 10)
      if (!Number.isFinite(minutes) || minutes <= 0) return { ok: false as const, error: `议题「${name}」的时长无效` }
      const begin = addMinutes(start, offset)
      offset += minutes
      const end = addMinutes(start, offset)
      parsed.push({ name, minutes, begin, end })
      offset += gap
    }
    const total = parsed.reduce((sum, p) => sum + p.minutes, 0)
    return { ok: true as const, parsed, total, end: addMinutes(start, offset - gap), withBuffer: offset, gap }
  }, [start, items, buffer])

  const text = useMemo(() => {
    if (!result.ok) return result.error
    const lines: string[] = []
    lines.push(`会议议程（${start} 开始，${result.end} 结束，共 ${result.total} 分钟）`)
    lines.push('')
    for (const [i, p] of result.parsed.entries()) {
      lines.push(`${i + 1}. ${p.begin}–${p.end}（${p.minutes} 分钟）${p.name}`)
    }
    lines.push('')
    lines.push('会后待办（责任人 / 截止日）：')
    for (const p of result.parsed) lines.push(`  □ [${p.name}] 负责人：___  截止：___`)
    return lines.join('\n')
  }, [result, start])

  return (
    <ToolLayout
      title="会议议程生成器"
      description="按议题与时长自动排出时间轴，支持议题间隔缓冲，并生成可直接粘贴的议程与待办模板。"
    >
      <Panel title="会议设置">
        <div className="grid2">
          <Field label="开始时间">
            <Input value={start} onChange={setStart} type="time" ariaLabel="开始时间" />
          </Field>
          <Field label="议题间隔（分钟）" hint="用于切换与提问">
            <Input value={buffer} onChange={setBuffer} type="number" min={0} step={1} ariaLabel="议题间隔" />
          </Field>
        </div>
      </Panel>

      <Panel title="议题与时长">
        <Field label="每行一个议题" hint="格式：议题名称, 分钟">
          <TextBox value={items} onChange={setItems} rows={6} placeholder="项目进展同步, 15" />
        </Field>
        {!result.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{result.error}</div>}
      </Panel>

      {result.ok && (
        <Panel title="议程表">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">{result.end} 结束</span>
            <span className="chip mono">{result.total} 分钟</span>
            <span className="chip mono">{result.parsed.length} 个议题</span>
          </div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <thead>
              <tr><th>#</th><th>时间</th><th>议题</th><th>时长</th></tr>
            </thead>
            <tbody>
              {result.parsed.map((p, i) => (
                <tr key={`${p.name}-${i}`}>
                  <td className="mono">{i + 1}</td>
                  <td className="mono">{p.begin}–{p.end}</td>
                  <td>{p.name}</td>
                  <td className="mono">{p.minutes} 分</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel
        title="议程文本"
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
          <li>议题行格式：`议题名称, 分钟数`，省略时长按 10 分钟计；逗号支持中英文。</li>
          <li>隔间缓冲用于议题切换、提问与记录，实际会议常常需要 10–15% 的弹性时间。</li>
          <li>建议单个议题不超过 20 分钟，超过就拆成「同步」与「决策」两段。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
