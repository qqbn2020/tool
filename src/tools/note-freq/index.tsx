import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

// A4 = 440 Hz 为基准，MIDI 编号 69
const midiToFreq = (midi: number, a4 = 440): number => a4 * 2 ** ((midi - 69) / 12)
const midiToName = (midi: number): string => `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`
const nameToMidi = (text: string): number | null => {
  const match = text.trim().toUpperCase().replace(/♯/g, '#').match(/^([A-G])(#|B)?(-?\d{1,2})$/)
  if (!match) return null
  const base = NAMES.indexOf(match[1])
  if (base < 0) return null
  const accidental = match[2] === '#' ? 1 : match[2] === 'B' ? -1 : 0
  return (Number(match[3]) + 1) * 12 + base + accidental
}

const cents = (a: number, b: number): number => 1200 * Math.log2(a / b)

export default function NoteFreqTool() {
  const [mode, setMode] = useState<'note' | 'freq'>('note')
  const [note, setNote] = useState('A4')
  const [freq, setFreq] = useState('261.63')
  const [a4, setA4] = useState('440')
  const [sampleRate, setSampleRate] = useState('48000')
  const toast = useToast()

  const base = Math.max(400, Math.min(480, Number(a4) || 440))
  const rate = Math.max(8000, Number(sampleRate) || 48000)

  const fromNote = useMemo(() => {
    const midi = nameToMidi(note)
    if (midi === null) return null
    const hz = midiToFreq(midi, base)
    return { midi, hz, period: 1 / hz, samples: rate / hz }
  }, [note, base, rate])

  const fromFreq = useMemo(() => {
    const hz = Number(freq)
    if (!Number.isFinite(hz) || hz <= 0) return null
    const midiFloat = 69 + 12 * Math.log2(hz / base)
    const nearest = Math.round(midiFloat)
    return {
      midiFloat,
      nearest,
      name: midiToName(nearest),
      nearestHz: midiToFreq(nearest, base),
      offset: (midiFloat - nearest) * 100,
      period: 1 / hz,
      samples: rate / hz,
    }
  }, [freq, base, rate])

  const octaveTable = useMemo(() => {
    const start = 60 // C4
    return Array.from({ length: 13 }, (_, i) => {
      const midi = start + i
      const hz = midiToFreq(midi, base)
      return { name: midiToName(midi), midi, hz }
    })
  }, [base])

  return (
    <ToolLayout title="音名与频率换算" description="调音器对照、合成器设参数、音频代码算周期，A4=440 到任意基准都能换">
      <Panel
        title="方向"
        action={
          <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Segmented
              value={mode}
              onChange={(value) => setMode(value as 'note' | 'freq')}
              options={[
                { value: 'note', label: '音名 → 频率' },
                { value: 'freq', label: '频率 → 音名' },
              ]}
            />
            <Field label="A4 基准（Hz）" inline hint="乐队常用 442、管乐 441">
              <Input value={a4} onChange={setA4} type="number" min={400} max={480} step={0.1} ariaLabel="A4 基准" style={{ width: 110 }} />
            </Field>
            <Field label="采样率（Hz）" inline>
              <Input value={sampleRate} onChange={setSampleRate} type="number" step={1000} ariaLabel="采样率" style={{ width: 120 }} />
            </Field>
          </div>
        }
      >
        {mode === 'note' ? (
          <>
            <Field label="音名" hint="C4 = 中央 C，A4 = 440，带 # 为升号">
              <Input value={note} onChange={setNote} ariaLabel="音名" style={{ width: 160 }} />
            </Field>
            {fromNote ? (
              <table className="data-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr>
                    <td style={{ width: 170 }}>频率</td>
                    <td className="mono" style={{ fontWeight: 600, color: 'var(--accent)' }}>{fromNote.hz.toFixed(3)} Hz</td>
                  </tr>
                  <tr>
                    <td>MIDI 编号</td>
                    <td className="mono">{fromNote.midi}</td>
                  </tr>
                  <tr>
                    <td>周期</td>
                    <td className="mono">{(fromNote.period * 1000).toFixed(4)} ms</td>
                  </tr>
                  <tr>
                    <td>{rate} Hz 下每周期采样点</td>
                    <td className="mono">{fromNote.samples.toFixed(3)}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>音名格式如 C4、A4、F#3、Bb5</p>
            )}
          </>
        ) : (
          <>
            <Field label="频率（Hz）">
              <Input value={freq} onChange={setFreq} type="number" min={1} step={0.01} ariaLabel="频率" style={{ width: 180 }} />
            </Field>
            {fromFreq ? (
              <table className="data-table" style={{ marginTop: 12 }}>
                <tbody>
                  <tr>
                    <td style={{ width: 170 }}>最近音名</td>
                    <td className="mono" style={{ fontWeight: 600, color: 'var(--accent)' }}>{fromFreq.name}（{fromFreq.nearestHz.toFixed(2)} Hz）</td>
                  </tr>
                  <tr>
                    <td>音分偏差</td>
                    <td className="mono" style={{ color: Math.abs(fromFreq.offset) < 5 ? 'var(--success)' : 'var(--warning)' }}>
                      {fromFreq.offset >= 0 ? '+' : ''}{fromFreq.offset.toFixed(1)} cents
                    </td>
                  </tr>
                  <tr>
                    <td>MIDI（含小数）</td>
                    <td className="mono">{fromFreq.midiFloat.toFixed(3)}</td>
                  </tr>
                  <tr>
                    <td>周期 / 采样点</td>
                    <td className="mono">{(fromFreq.period * 1000).toFixed(4)} ms / {fromFreq.samples.toFixed(3)}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: 13.5 }}>请输入大于 0 的频率</p>
            )}
          </>
        )}
      </Panel>

      <Panel
        title="一个八度（C4–C5）"
        action={
          <Button
            variant="ghost"
            onClick={() => copyText(octaveTable.map((item) => `${item.name}\t${item.hz.toFixed(2)} Hz`).join('\n')).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制
          </Button>
        }
      >
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 110 }}>音名</th>
              <th style={{ width: 130 }}>频率</th>
              <th style={{ width: 100 }}>MIDI</th>
              <th>与 A4 的音分差</th>
            </tr>
          </thead>
          <tbody>
            {octaveTable.map((row) => (
              <tr key={row.midi}>
                <td className="mono" style={{ fontWeight: midiToName(row.midi).startsWith('C') ? 600 : undefined }}>{row.name}</td>
                <td className="mono">{row.hz.toFixed(2)} Hz</td>
                <td className="mono">{row.midi}</td>
                <td className="mono">{cents(row.hz, base).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ResultBox
          rows={4}
          value={`十二平均律：f = A4 × 2^((MIDI − 69) / 12)
半音 = 100 cents，八度 = 12 半音 = 1200 cents
C4（中央 C）= 261.63 Hz，A4 = 440 Hz，G4 = 392.00 Hz

合成器里若 44.1 kHz 采样，A4 每周期 100.2 个采样点，
想对齐整数长度就用单周期波表（wavetable）而非直接算正弦。`}
        />
      </Panel>
    </ToolLayout>
  )
}
