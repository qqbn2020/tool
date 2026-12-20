import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented } from '../../shared/components/Controls'

const SAMPLE = `The quick brown fox jumps over the lazy dog while the autumn wind moves through the tall grass. Good typing is less about speed than about rhythm: keep your wrists relaxed, let your fingers return to the home row, and never look down at the keyboard. Accuracy first, then speed will follow naturally as your hands learn the shape of each word.`

export default function TypingTestTool() {
  const [duration, setDuration] = useState<'30' | '60'>('30')
  const [typed, setTyped] = useState('')
  const [running, setRunning] = useState(false)
  const [left, setLeft] = useState(30)
  const [done, setDone] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const startRef = useRef(0)

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      const sec = Number(duration)
      const elapsed = (Date.now() - startRef.current) / 1000
      const remain = Math.max(0, Math.ceil(sec - elapsed))
      setLeft(remain)
      if (remain <= 0) {
        setRunning(false)
        setDone(true)
      }
    }, 200)
    return () => window.clearInterval(timer)
  }, [running, duration])

  const stats = useMemo(() => {
    const target = SAMPLE.slice(0, typed.length)
    let correct = 0
    for (let i = 0; i < typed.length; i++) if (typed[i] === SAMPLE[i]) correct++
    const total = typed.length
    const accuracy = total === 0 ? 100 : (correct / total) * 100
    const used = Number(duration) - left
    const minutes = Math.max(used, 1) / 60
    const wpm = correct / 5 / minutes
    const rawWpm = total / 5 / minutes
    const errors = total - correct
    return { accuracy, wpm, rawWpm, errors, correct, total, target }
  }, [typed, left, duration])

  const start = () => {
    setTyped('')
    setDone(false)
    setLeft(Number(duration))
    startRef.current = Date.now()
    setRunning(true)
    inputRef.current?.focus()
  }

  const reset = () => {
    setRunning(false)
    setDone(false)
    setTyped('')
    setLeft(Number(duration))
  }

  return (
    <ToolLayout
      title="打字速度测试"
      description="照打内置英文段落，测 30 秒或 60 秒内的 WPM 与准确率，全部在本地进行。"
    >
      <Panel title="设置">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Field label="时长" inline>
            <Segmented
              value={duration}
              onChange={value => {
                setDuration(value as '30' | '60')
                reset()
              }}
              options={[
                { value: '30', label: '30 秒' },
                { value: '60', label: '60 秒' },
              ]}
            />
          </Field>
          <Button onClick={start} variant="primary">开始</Button>
          <Button onClick={reset} variant="ghost">重置</Button>
          <span className="chip mono">{running ? `剩余 ${left}s` : done ? '已结束' : '待开始'}</span>
        </div>
      </Panel>

      <Panel title="对照文本">
        <div
          className="mono"
          style={{
            lineHeight: 1.9,
            fontSize: 16,
            padding: 14,
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            wordBreak: 'break-word',
          }}
        >
          {SAMPLE.split('').map((ch, i) => {
            const t = typed[i]
            const color = t === undefined ? 'var(--text-muted)' : t === ch ? 'var(--success)' : 'var(--danger)'
            const bg = t === undefined ? 'transparent' : t === ch ? 'transparent' : 'var(--danger-soft)'
            return (
              <span key={i} style={{ color, background: bg, borderRadius: 2 }}>
                {ch}
              </span>
            )
          })}
        </div>
        <textarea
          ref={inputRef}
          value={typed}
          onChange={e => {
            if (!running) return
            setTyped(e.target.value.slice(0, SAMPLE.length))
          }}
          rows={4}
          placeholder="点「开始」后在这里照打上面的文字"
          style={{
            width: '100%',
            marginTop: 12,
            padding: 12,
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: 15,
            lineHeight: 1.7,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            color: 'var(--text)',
            resize: 'vertical',
          }}
        />
      </Panel>

      <Panel title="成绩">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{stats.wpm.toFixed(1)} WPM</span>
          <span className="chip mono">原始 {stats.rawWpm.toFixed(1)} WPM</span>
          <span className="chip mono">准确率 {stats.accuracy.toFixed(1)}%</span>
          <span className="chip mono">{stats.errors} 处错误</span>
          <span className="chip mono">{stats.total} / {SAMPLE.length} 字符</span>
        </div>
        <div className="faint" style={{ marginTop: 10, fontSize: 13 }}>
          WPM 按「正确字符数 ÷ 5 ÷ 分钟」计算，是英文打字的通用口径；中文打字通常按字/分钟另算。
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>提升顺序：先练准确率（≥97%），再练速度，错误率高时速度毫无意义。</li>
          <li>英文日常办公 40–60 WPM 够用，专业打字员 80–100 WPM。</li>
          <li>不要回改错字，边打边改会打乱节奏，测速时应尽量保持匀速。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
