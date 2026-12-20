import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Select } from '../../shared/components/Controls'

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const DIGITS = '0123456789'.split('')

function randomText(pool: string[], length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) out += pool[Math.floor(Math.random() * pool.length)]
  return out
}

export default function MorsePracticeTool() {
  const [mode, setMode] = useState('letters')
  const [length, setLength] = useState('3')
  const [wpm, setWpm] = useState('15')
  const [freq, setFreq] = useState('700')
  const [volume, setVolume] = useState('0.3')
  const [target, setTarget] = useState('SOS')
  const [input, setInput] = useState('')
  const [result, setResult] = useState<'idle' | 'ok' | 'fail'>('idle')
  const [answer, setAnswer] = useState('')
  const [stats, setStats] = useState({ total: 0, correct: 0, streak: 0, best: 0 })

  const ctxRef = useRef<AudioContext | null>(null)
  const timersRef = useRef<number[]>([])

  const pool = mode === 'letters' ? LETTERS : mode === 'digits' ? DIGITS : [...LETTERS, ...DIGITS]

  const nextQuestion = useCallback(() => {
    setTarget(randomText(pool, Math.max(1, Number(length) || 3)))
    setInput('')
    setResult('idle')
    setAnswer('')
  }, [pool, length])

  useEffect(() => {
    nextQuestion()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, length])

  const stop = useCallback(() => {
    timersRef.current.forEach(id => window.clearTimeout(id))
    timersRef.current = []
    const ctx = ctxRef.current
    if (ctx) {
      void ctx.close()
      ctxRef.current = null
    }
  }, [])

  useEffect(() => stop, [stop])

  const play = useCallback(() => {
    stop()
    const unitMs = 1200 / Math.max(5, Number(wpm) || 15)
    const rate = Math.max(300, Math.min(1200, Number(freq) || 700))
    const gainValue = Math.max(0.02, Math.min(1, Number(volume) || 0.3))
    const ctx = new AudioContext()
    ctxRef.current = ctx
    let cursor = 0
    const schedule = (durationMs: number, tone: boolean) => {
      if (tone) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = rate
        const start = ctx.currentTime + cursor / 1000
        const end = start + durationMs / 1000
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.005)
        gain.gain.setValueAtTime(gainValue, Math.max(start + 0.006, end - 0.005))
        gain.gain.exponentialRampToValueAtTime(0.0001, end)
        osc.connect(gain).connect(ctx.destination)
        osc.start(start)
        osc.stop(end + 0.01)
      }
      cursor += durationMs
    }
    const text = target.toUpperCase()
    text.split('').forEach((char, index) => {
      const code = MORSE[char]
      if (!code) return
      code.split('').forEach((symbol, symbolIndex) => {
        schedule(symbol === '.' ? unitMs : unitMs * 3, true)
        if (symbolIndex < code.length - 1) schedule(unitMs, false)
      })
      if (index < text.length - 1) schedule(unitMs * 3, false)
    })
    const totalMs = cursor + 200
    const timer = window.setTimeout(() => stop(), totalMs)
    timersRef.current.push(timer)
  }, [stop, wpm, freq, volume, target])

  const check = () => {
    const expected = target.toUpperCase().replace(/\s+/g, '')
    const given = input.toUpperCase().replace(/[\s|-]/g, '')
    const ok = given === expected
    setResult(ok ? 'ok' : 'fail')
    setAnswer(target.split('').map(char => `${char} ${MORSE[char] ?? ''}`).join('   '))
    setStats(prev => {
      const streak = ok ? prev.streak + 1 : 0
      return {
        total: prev.total + 1,
        correct: prev.correct + (ok ? 1 : 0),
        streak,
        best: Math.max(prev.best, streak),
      }
    })
  }

  const codeText = useMemo(
    () => target.split('').map(char => MORSE[char] ?? '').join(' / '),
    [target],
  )

  const accuracy = stats.total ? Math.round((stats.correct / stats.total) * 100) : 0

  return (
    <ToolLayout
      title="摩斯电码听辨练习"
      description="听一段电码，把听到的字符敲进输入框，练到能凭耳朵分辨点划节奏"
    >
      <Panel title="练习设置">
        <div className="grid2">
          <Field label="字符集">
            <Select
              value={mode}
              onChange={value => {
                setMode(value)
                setStats({ total: 0, correct: 0, streak: 0, best: 0 })
              }}
              options={[
                { value: 'letters', label: '字母 A–Z' },
                { value: 'digits', label: '数字 0–9' },
                { value: 'mixed', label: '字母 + 数字' },
              ]}
            />
          </Field>
          <Field label="每题字符数">
            <Input value={length} onChange={setLength} type="number" min={1} max={8} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="速度 (WPM)" hint="15 WPM 适合入门，20+ 接近实用">
            <Input value={wpm} onChange={setWpm} type="number" min={5} max={35} />
          </Field>
          <Field label="音调 (Hz)" hint="600–800 最容易分辨">
            <Input value={freq} onChange={setFreq} type="number" min={300} max={1200} />
          </Field>
        </div>
        <Field label={`音量 ${Math.round((Number(volume) || 0.3) * 100)}%`}>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={volume}
            onChange={event => setVolume(event.target.value)}
            style={{ width: '100%' }}
          />
        </Field>
      </Panel>

      <Panel
        title="听写"
        action={<span className={`chip ${result === 'ok' ? 'chip-ok' : ''}`}>{`正确 ${stats.correct} / ${stats.total}`}</span>}
      >
        <div className="row">
          <Button onClick={play}>
            播放
          </Button>
          <Button variant="ghost" onClick={nextQuestion}>
            换一题
          </Button>
          <Button
            variant="ghost"
            onClick={() => setAnswer(codeText)}
          >
            显示电码
          </Button>
          <Button variant="ghost" onClick={() => setAnswer(target)}>
            显示答案
          </Button>
        </div>
        <div style={{ marginTop: 14 }}>
          <Field label="你听到的字符">
            <Input
              value={input}
              onChange={value => {
                setInput(value)
                setResult('idle')
              }}
              placeholder="输入字母或数字，如 SOS"
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <Button onClick={check} disabled={!input.trim()}>
            提交
          </Button>
          <Button variant="ghost" onClick={nextQuestion}>
            下一题
          </Button>
        </div>
        {result !== 'idle' && (
          <div
            style={{
              marginTop: 12,
              fontSize: 13,
              lineHeight: 1.8,
              color: result === 'ok' ? 'var(--success)' : 'var(--danger)',
            }}
          >
            {result === 'ok' ? '✓ 完全正确' : `✗ 正确答案是 ${target}`}
          </div>
        )}
        {answer && (
          <div className="mono faint" style={{ marginTop: 8, fontSize: 12, wordBreak: 'break-all' }}>
            {answer}
          </div>
        )}
      </Panel>

      <Panel title="战绩">
        <table className="data-table">
          <tbody>
            <tr>
              <th>正确率</th>
              <td>{accuracy}%</td>
              <th>连对</th>
              <td>{stats.streak}</td>
            </tr>
            <tr>
              <th>最长连对</th>
              <td>{stats.best}</td>
              <th>已练题数</th>
              <td>{stats.total}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="听辨技巧">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>不要一个点一个划地数，把整个字符当成一个「节奏型」记，比如 C `-.-.` 是「长短短长」。</li>
          <li>先练字母里的 E T A N I M，这 6 个占英文文本一半以上。</li>
          <li>数字都是 5 个符号，规律极强：1 是「一点四划」，5 是「五点」，逐位递减。</li>
          <li>速度提不上去时先降 WPM 保证 100% 正确率，再慢慢加速，比硬练快。</li>
          <li>本工具的播放使用 Web Audio 合成正弦波，音量已做淡入淡出，不会出现爆音。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
