import { useEffect, useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Range, ResultBox, TextBox } from '../../shared/components/Controls'

const MORSE: Record<string, string> = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....',
  i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.',
  q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-',
  y: '-.--', z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
  '"': '.-..-.', $: '...-..-', '@': '.--.-.',
}

interface Unit {
  on: boolean
  units: number
}

function toMorse(text: string): { code: string; unknown: string[] } {
  const unknown = new Set<string>()
  const words = text
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      [...word]
        .map((char) => {
          const code = MORSE[char]
          if (!code) {
            unknown.add(char)
            return ''
          }
          return code
        })
        .filter(Boolean)
        .join(' '),
    )
    .filter(Boolean)
  return { code: words.join(' / '), unknown: [...unknown] }
}

/** 把 ".-" 序列展开成 通/断 × 单位数 的时间轴 */
function toTimeline(code: string): Unit[] {
  const timeline: Unit[] = []
  const chars = code.split(' ')
  chars.forEach((token, index) => {
    if (token === '/') {
      timeline.push({ on: false, units: 6 })
      return
    }
    for (let i = 0; i < token.length; i += 1) {
      timeline.push({ on: true, units: token[i] === '-' ? 3 : 1 })
      if (i < token.length - 1) timeline.push({ on: false, units: 1 })
    }
    if (index < chars.length - 1) timeline.push({ on: false, units: 3 })
  })
  // 合并相邻同类间隔，避免排一堆静音节点
  const merged: Unit[] = []
  for (const unit of timeline) {
    const last = merged[merged.length - 1]
    if (last && last.on === unit.on) last.units += unit.units
    else merged.push({ ...unit })
  }
  return merged
}

export default function MorseAudioTool() {
  const [text, setText] = useState('SOS ToolHub')
  const [wpm, setWpm] = useState(16)
  const [freq, setFreq] = useState(650)
  const [volume, setVolume] = useState(40)
  const [playing, setPlaying] = useState(false)
  const contextRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)

  const { code, unknown } = useMemo(() => toMorse(text), [text])
  const timeline = useMemo(() => toTimeline(code), [code])
  const totalUnits = useMemo(() => timeline.reduce((sum, unit) => sum + unit.units, 0), [timeline])
  const dotMs = 1200 / Math.max(5, wpm)
  const totalSeconds = (totalUnits * dotMs) / 1000

  const stop = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const context = contextRef.current
    contextRef.current = null
    if (context) void context.close()
    setPlaying(false)
  }

  useEffect(() => stop, [])

  const play = () => {
    stop()
    if (timeline.length === 0) return
    const AudioCtor = window.AudioContext
    const context = new AudioCtor()
    contextRef.current = context
    const master = context.createGain()
    master.gain.value = Math.max(0, Math.min(1, volume / 100))
    master.connect(context.destination)

    const unit = dotMs / 1000
    let cursor = context.currentTime + 0.12
    for (const segment of timeline) {
      const duration = segment.units * unit
      if (segment.on) {
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.value = freq
        // 两端 5ms 渐变，否则会有咔嗒声
        gain.gain.setValueAtTime(0, cursor)
        gain.gain.linearRampToValueAtTime(1, cursor + 0.005)
        gain.gain.setValueAtTime(1, cursor + duration - 0.005)
        gain.gain.linearRampToValueAtTime(0, cursor + duration)
        oscillator.connect(gain)
        gain.connect(master)
        oscillator.start(cursor)
        oscillator.stop(cursor + duration)
      }
      cursor += duration
    }

    setPlaying(true)
    const totalMs = (cursor - context.currentTime + 0.1) * 1000
    timerRef.current = window.setTimeout(() => {
      contextRef.current = null
      void context.close()
      timerRef.current = null
      setPlaying(false)
    }, totalMs)
  }

  const chars = useMemo(() => {
    const seen = new Set<string>()
    const list: { char: string; code: string }[] = []
    for (const char of text.toLowerCase()) {
      if (char === ' ' || char === '\n' || seen.has(char)) continue
      const mapped = MORSE[char]
      if (!mapped) continue
      seen.add(char)
      list.push({ char, code: mapped })
    }
    return list
  }, [text])

  return (
    <ToolLayout
      title="摩斯电码发声"
      description="文字转电码并按真实 CW 节奏发声：点 1 单位、划 3 单位、符号内间隔 1、符号间 3、词间 7"
    >
      <Panel title="内容">
        <TextBox value={text} onChange={setText} rows={3} />
        <div className="row" style={{ marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
          <span className="chip">{totalUnits} 个单位</span>
          <span className="chip">预计 {totalSeconds.toFixed(1)} 秒</span>
          <span className="chip">点 {Math.round(dotMs)} ms</span>
          {unknown.length > 0 && <span className="chip">无法编码：{unknown.join(' ')}</span>}
        </div>
      </Panel>

      <Panel title="速度与音调">
        <div className="grid2">
          <Field label={`速度 ${wpm} WPM`} hint="业余考试常用 12–20 WPM，越小越慢">
            <Range value={wpm} onChange={setWpm} min={5} max={35} step={1} ariaLabel="速度" />
          </Field>
          <Field label={`音调 ${freq} Hz`} hint="600–800 Hz 是电台常用区间">
            <Range value={freq} onChange={setFreq} min={300} max={1200} step={10} ariaLabel="音调" />
          </Field>
        </div>
        <Field label={`音量 ${volume}%`}>
          <Range value={volume} onChange={setVolume} min={0} max={100} step={5} ariaLabel="音量" />
        </Field>
        <div className="row" style={{ gap: 8 }}>
          <Button onClick={play} disabled={playing || totalUnits === 0}>
            {playing ? '播放中…' : '播放'}
          </Button>
          <Button variant="ghost" onClick={stop} disabled={!playing}>
            停止
          </Button>
        </div>
      </Panel>

      <Panel title="电码">
        <ResultBox value={code || '（无可编码字符）'} rows={4} />
      </Panel>

      <Panel title="本次用到的字符" action={<span className="chip">{chars.length} 个</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>字符</th>
              <th>电码</th>
            </tr>
          </thead>
          <tbody>
            {chars.map((row) => (
              <tr key={row.char}>
                <td className="mono">{row.char}</td>
                <td className="mono">{row.code}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="收听要点">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>听抄靠的是节奏而不是长短符号：先练「点划组合的整体音型」，逐符号数点会跟不上速度。</li>
          <li>真实 CW 里字母间通常按 3 个单位留白，词间 7 个单位；手键发报时这些间隔往往不标准。</li>
          <li>发报时电脑端扬声器外放容易被麦克风拾取导致回声，练习听抄建议戴耳机。</li>
          <li>国际遇险频率 500 kHz（历史）、业余段常用 7023 kHz 附近，但这里只是本地音调，不发射任何信号。</li>
          <li>浏览器需要用户点击后才能启动音频（自动播放策略），所以必须手动点「播放」。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
