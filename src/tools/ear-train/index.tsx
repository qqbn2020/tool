import { useCallback, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented } from '../../shared/components/Controls'

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const INTERVALS: { semitone: number; label: string }[] = [
  { semitone: 2, label: '大二度' },
  { semitone: 4, label: '大三度' },
  { semitone: 5, label: '纯四度' },
  { semitone: 7, label: '纯五度' },
  { semitone: 9, label: '大六度' },
  { semitone: 12, label: '纯八度' },
]

type Mode = 'note' | 'interval'

interface Question {
  base: number
  answer: number
}

export default function EarTrainTool() {
  const [mode, setMode] = useState<Mode>('note')
  const [question, setQuestion] = useState<Question>({ base: 60, answer: 4 })
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [total, setTotal] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)

  const ctxRef = useRef<AudioContext | null>(null)

  const ensure = useCallback(() => {
    let ctx = ctxRef.current
    if (!ctx) {
      ctx = new AudioContext()
      ctxRef.current = ctx
    }
    void ctx.resume()
    return ctx
  }, [])

  const tone = useCallback((midi: number, at: number, duration: number) => {
    const ctx = ensure()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12)
    const start = ctx.currentTime + at
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + duration + 0.05)
  }, [ensure])

  const next = useCallback((currentMode: Mode = mode, play = true) => {
    if (currentMode === 'note') {
      const base = 60 + Math.floor(Math.random() * 12)
      setQuestion({ base, answer: base })
      if (play) tone(base, 0, 0.9)
      return
    }
    const base = 55 + Math.floor(Math.random() * 14)
    const interval = INTERVALS[Math.floor(Math.random() * INTERVALS.length)]
    setQuestion({ base, answer: interval.semitone })
    if (play) {
      tone(base, 0, 0.8)
      tone(base + interval.semitone, 0.95, 0.9)
    }
  }, [mode, tone])

  const answer = (value: number) => {
    if (feedback) return
    const isNoteMode = mode === 'note'
    const ok = isNoteMode ? value === question.answer % 12 : value === question.answer
    const correctText = isNoteMode
      ? NAMES[question.answer % 12] + (Math.floor(question.answer / 12) - 1)
      : INTERVALS.filter((item) => item.semitone === question.answer).map((item) => item.label).join('')
    setTotal((n) => n + 1)
    if (ok) {
      setCorrect((n) => n + 1)
      setStreak((n) => {
        const nextStreak = n + 1
        setBest((b) => (nextStreak > b ? nextStreak : b))
        return nextStreak
      })
      setFeedback({ ok: true, text: '正确，就是 ' + correctText })
    } else {
      setStreak(0)
      setFeedback({ ok: false, text: '答案是 ' + correctText })
    }
  }

  const replay = () => {
    if (mode === 'note') {
      tone(question.answer, 0, 0.9)
      return
    }
    tone(question.base, 0, 0.8)
    tone(question.base + question.answer, 0.95, 0.9)
  }

  const switchMode = (value: Mode) => {
    setMode(value)
    setFeedback(null)
    setTotal(0)
    setCorrect(0)
    setStreak(0)
    next(value, false)
  }

  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0

  return (
    <ToolLayout description="听音辨音练习：随机播放一个音让你认音名，或播放两个音让你判断音程，全程本地合成">
      <Panel title="模式与得分">
        <div className="row" style={{ gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented value={mode} onChange={(value) => switchMode(value)} options={[{ value: 'note', label: '音名识别' }, { value: 'interval', label: '音程听辨' }]} />
          <span className="chip">正确率 {accuracy}%</span>
          <span className="chip">已答 {total} 题</span>
          <span className="chip">连对 {streak}</span>
          <span className="chip">最佳 {best}</span>
        </div>
        <div className="row" style={{ gap: 10, marginTop: 14 }}>
          <Button onClick={() => { setFeedback(null); next(mode, true) }}>播放新题</Button>
          <Button variant="ghost" onClick={replay}>重听本题</Button>
        </div>
        {feedback && (
          <p style={{ marginTop: 12, fontSize: 13.5, color: feedback.ok ? 'var(--success)' : 'var(--danger)' }}>{feedback.text}</p>
        )}
      </Panel>

      <Panel title={mode === 'note' ? '这是哪个音？' : '这两个音构成什么音程？'}>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {mode === 'note'
            ? NAMES.map((name, index) => (
                <Button key={name} variant="ghost" onClick={() => answer(index)} disabled={!!feedback}>{name}</Button>
              ))
            : INTERVALS.map((item) => (
                <Button key={item.label} variant="ghost" onClick={() => answer(item.semitone)} disabled={!!feedback}>{item.label}</Button>
              ))}
        </div>
        {feedback && (
          <div className="row" style={{ gap: 10, marginTop: 14 }}>
            <Button onClick={() => { setFeedback(null); next(mode, true) }}>下一题</Button>
          </div>
        )}
      </Panel>

      <Panel title="练习建议">
        <p className="faint" style={{ margin: 0, lineHeight: 1.9 }}>
          音名识别练的是「听到就说出音名」，先从 C 大调音阶的 C、E、G 三个音开始熟悉，再扩展到全部十二个半音。
          音程听辨先从纯八度、纯五度这种最协和的音程入手，再练三度与大二度。
          每轮 20 题左右，正确率稳定在 90% 以上再加难度。
        </p>
      </Panel>
    </ToolLayout>
  )
}
