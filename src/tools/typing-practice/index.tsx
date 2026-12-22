import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, TextBox } from '../../shared/components/Controls'

const EN = `The quick brown fox jumps over the lazy dog. Practice makes a habit, and a habit makes typing effortless. Keep your fingers on the home row, look at the screen instead of the keyboard, and let your speed grow on its own. Accuracy first, speed later.`

const ZH = `打字这件事，快不是目的，稳才是。先把手指放在基准键位上，眼睛盯着屏幕而不是键盘，让每一个字都落在正确的键上。速度会随着肌肉记忆自然长出来，错误却会一直留在习惯里。所以先求准，再求快。练十分钟，比一次性练一小时更有效。`

export default function TypingPracticeTool() {
  const [lang, setLang] = useState('en')
  const [custom, setCustom] = useState('')
  const [input, setInput] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [finishedAt, setFinishedAt] = useState<number | null>(null)
  const [tick, setTick] = useState(0)
  const areaRef = useRef<HTMLTextAreaElement>(null)

  const text = (custom.trim() || (lang === 'en' ? EN : ZH)).replace(/\s+/g, ' ')
  const typed = input
  const correct = useMemo(() => {
    let n = 0
    for (let i = 0; i < typed.length; i++) if (typed[i] === text[i]) n++
    return n
  }, [typed, text])
  const errors = typed.length - correct
  const done = typed.length >= text.length

  useEffect(() => {
    if (startedAt && !finishedAt) {
      const t = window.setInterval(() => setTick((v) => v + 1), 200)
      return () => window.clearInterval(t)
    }
  }, [startedAt, finishedAt, tick])

  useEffect(() => {
    if (done && startedAt && !finishedAt) setFinishedAt(Date.now())
  }, [done, startedAt, finishedAt])

  const elapsedMs = startedAt ? (finishedAt ?? Date.now()) - startedAt : 0
  const minutes = elapsedMs / 60000
  const wpm = minutes > 0.02 ? Math.round((correct / 5) / minutes) : 0
  const cpm = minutes > 0.02 ? Math.round(correct / minutes) : 0
  const accuracy = typed.length ? Math.round((correct / typed.length) * 100) : 100

  const reset = () => {
    setInput('')
    setStartedAt(null)
    setFinishedAt(null)
    setTick(0)
    areaRef.current?.focus()
  }

  const onInput = (v: string) => {
    if (!startedAt) setStartedAt(Date.now())
    setInput(v.slice(0, text.length))
  }

  return (
    <ToolLayout description="照着上面文字打一遍，实时显示每个字的对错，结束后给出速度（WPM）与准确率">
      <Panel title="练习文本">
        <Segmented
          value={lang}
          onChange={(v) => { setLang(v); reset() }}
          options={[{ value: 'en', label: '英文' }, { value: 'zh', label: '中文' }]}
        />
        <div style={{ marginTop: 12 }}>
          <Field label="自定义文本（可选）">
            <TextBox value={custom} onChange={setCustom} rows={3} placeholder="粘贴想练的文章，留空则用内置示例" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <span className="chip">{text.length} 字符</span>
          <Button variant="ghost" onClick={reset}>重新开始</Button>
        </div>
      </Panel>

      <Panel title="原文">
        <div style={{ fontFamily: 'var(--mono)', fontSize: 16, lineHeight: 1.9, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {text.split('').map((ch, i) => {
            const state = i >= typed.length ? 'pending' : typed[i] === ch ? 'ok' : 'bad'
            return (
              <span
                key={i}
                style={{
                  color: state === 'ok' ? 'var(--success, #16a34a)' : state === 'bad' ? 'var(--danger)' : 'var(--text-2)',
                  background: i === typed.length ? 'var(--surface-3)' : undefined,
                  textDecoration: state === 'bad' ? 'underline wavy var(--danger)' : undefined,
                }}
              >{ch}</span>
            )
          })}
        </div>
      </Panel>

      <Panel title="输入区">
        <textarea
          ref={areaRef}
          value={input}
          onChange={(e) => onInput(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          rows={4}
          placeholder="点击这里开始，第一下按键就开始计时"
          style={{ width: '100%', fontFamily: 'var(--mono)', fontSize: 15, padding: 12, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', resize: 'vertical' }}
        />
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <span className="chip">速度 {wpm} WPM</span>
          <span className="chip">{cpm} 字符/分</span>
          <span className="chip">准确率 {accuracy}%</span>
          <span className="chip">错字 {errors}</span>
          <span className="chip">用时 {minutes > 0 ? minutes.toFixed(1) + ' 分钟' : '未开始'}</span>
        </div>
        {done && (
          <p style={{ marginTop: 12, fontWeight: 600 }}>
            完成！速度 {wpm} WPM，准确率 {accuracy}%，共 {errors} 处错误。
            {accuracy >= 98 ? ' 准确率很稳，可以尝试提速了。' : ' 先放慢一点，把错字清掉再提速更划算。'}
          </p>
        )}
      </Panel>
    </ToolLayout>
  )
}
