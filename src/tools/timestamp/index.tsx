import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function formatLocal(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export default function TimestampTool() {
  const [tsInput, setTsInput] = useState('')
  const [dateInput, setDateInput] = useState('')
  const toast = useToast()

  const ts = tsInput.trim() ? Number(tsInput.trim()) : NaN
  const tsDate = Number.isFinite(ts) ? new Date(ts < 1e11 ? ts * 1000 : ts) : null
  const dateResult = tsDate && !Number.isNaN(tsDate.getTime()) ? formatLocal(tsDate) : ''

  const parsedDate = dateInput ? new Date(dateInput.replace(' ', 'T')) : null
  const dateTs = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.getTime() : 0

  const nowMs = Date.now()

  return (
    <ToolLayout title="时间戳转换" description="秒 / 毫秒时间戳与本地日期时间互相转换">
      <Panel
        title="当前时间戳"
        action={
          <Button
            onClick={async () => {
              if (await copyText(String(nowMs))) toast('已复制', 'success')
            }}
          >
            复制毫秒
          </Button>
        }
      >
        <div className="stack">
          <div className="spread">
            <span className="muted">毫秒 (ms)</span>
            <span className="mono">{nowMs}</span>
          </div>
          <div className="spread">
            <span className="muted">秒 (s)</span>
            <span className="mono">{Math.floor(nowMs / 1000)}</span>
          </div>
          <div className="spread">
            <span className="muted">本地时间</span>
            <span className="mono">{formatLocal(new Date(nowMs))}</span>
          </div>
        </div>
      </Panel>

      <Panel title="时间戳 → 日期">
        <TextBox value={tsInput} onChange={setTsInput} placeholder="输入 10 位秒级或 13 位毫秒级时间戳…" rows={2} />
        <div style={{ marginTop: 12 }}>
          <ResultBox value={dateResult} placeholder="转换后的本地时间…" />
        </div>
      </Panel>

      <Panel title="日期 → 时间戳">
        <TextBox
          value={dateInput}
          onChange={setDateInput}
          placeholder="例如 2026-12-18 14:30:00"
          rows={2}
        />
        <div className="stack" style={{ marginTop: 12 }}>
          <div className="spread">
            <span className="muted">毫秒</span>
            <span className="mono">{dateInput && dateTs ? dateTs : ''}</span>
          </div>
          <div className="spread">
            <span className="muted">秒</span>
            <span className="mono">{dateInput && dateTs ? Math.floor(dateTs / 1000) : ''}</span>
          </div>
        </div>
      </Panel>
    </ToolLayout>
  )
}
