import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ROTORS: { name: string; wiring: string; notch: string }[] = [
  { name: 'I', wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' },
  { name: 'II', wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' },
  { name: 'III', wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' },
  { name: 'IV', wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J' },
  { name: 'V', wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z' },
]
const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT'
const A = 65

const letterIndex = (char: string): number => char.toUpperCase().charCodeAt(0) - A

interface RotorState {
  rotor: number
  position: number
  ring: number
}

const stepRotor = (state: RotorState): RotorState => ({ ...state, position: (state.position + 1) % 26 })

const forward = (state: RotorState, letter: number): number => {
  const wiring = ROTORS[state.rotor].wiring
  const index = (state.position - state.ring + letter + 26) % 26
  const wired = letterIndex(wiring[index])
  return (wired + state.ring - state.position + 26) % 26
}

const backward = (state: RotorState, letter: number): number => {
  const wiring = ROTORS[state.rotor].wiring
  const contact = (state.position - state.ring + letter + 26) % 26
  const source = wiring.indexOf(String.fromCharCode(A + contact))
  return (source + state.ring - state.position + 26) % 26
}

const enigma = (text: string, setup: { left: RotorState; middle: RotorState; right: RotorState; plugboard: Map<number, number> }): string => {
  let left = { ...setup.left }
  let middle = { ...setup.middle }
  let right = { ...setup.right }
  const plug = setup.plugboard

  return text.replace(/[a-zA-Z]/g, (char) => {
    const rightNotch = letterIndex(ROTORS[right.rotor].notch)
    const middleNotch = letterIndex(ROTORS[middle.rotor].notch)
    if (middle.position === middleNotch) {
      middle = stepRotor(middle)
      left = stepRotor(left)
    } else if (right.position === rightNotch) {
      middle = stepRotor(middle)
    }
    right = stepRotor(right)

    let letter = letterIndex(char)
    letter = plug.get(letter) ?? letter
    letter = forward(right, letter)
    letter = forward(middle, letter)
    letter = forward(left, letter)
    letter = letterIndex(REFLECTOR_B[letter])
    letter = backward(left, letter)
    letter = backward(middle, letter)
    letter = backward(right, letter)
    letter = plug.get(letter) ?? letter
    return String.fromCharCode(A + letter)
  })
}

const parsePositions = (text: string): [number, number, number] => {
  const letters = text.toUpperCase().replace(/[^A-Z]/g, '').padEnd(3, 'A')
  return [letterIndex(letters[0]), letterIndex(letters[1]), letterIndex(letters[2])]
}

export default function EnigmaTool() {
  const [raw, setRaw] = useState('HELLOWORLD')
  const [rotorChoice, setRotorChoice] = useState<(0 | 1 | 2 | 3 | 4)[]>([0, 1, 2])
  const [positions, setPositions] = useState('AAA')
  const [rings, setRings] = useState('AAA')
  const [plugText, setPlugText] = useState('')
  const toast = useToast()

  const output = useMemo(() => {
    try {
      const [p0, p1, p2] = parsePositions(positions)
      const [r0, r1, r2] = parsePositions(rings)
      const plugboard = new Map<number, number>()
      for (const pair of plugText.toUpperCase().match(/[A-Z]{2}/g) ?? []) {
        const a = letterIndex(pair[0])
        const b = letterIndex(pair[1])
        if (a === b) continue
        plugboard.set(a, b)
        plugboard.set(b, a)
      }
      return enigma(raw, {
        left: { rotor: rotorChoice[0], position: p0, ring: r0 },
        middle: { rotor: rotorChoice[1], position: p1, ring: r1 },
        right: { rotor: rotorChoice[2], position: p2, ring: r2 },
        plugboard,
      })
    } catch (err) {
      return err instanceof Error ? err.message : '设置无效'
    }
  }, [raw, rotorChoice, positions, rings, plugText])

  return (
    <ToolLayout title="恩尼格玛机" description="三转子 + 反射器 B + 接线板，同一设置下加密两次即还原（AEAD 之前的对称密码）">
      <Panel title="机器设置">
        <div className="row" style={{ gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="转子（左 / 中 / 右）" hint="默认 I-II-III">
            <div className="row" style={{ gap: 8 }}>
              {[0, 1, 2].map((slot) => (
                <select
                  key={slot}
                  value={rotorChoice[slot]}
                  aria-label={`转子 ${slot + 1}`}
                  onChange={(event) => {
                    const next = [...rotorChoice] as (0 | 1 | 2 | 3 | 4)[]
                    next[slot] = Number(event.target.value) as 0 | 1 | 2 | 3 | 4
                    setRotorChoice(next)
                  }}
                  style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
                >
                  {ROTORS.map((rotor, index) => (
                    <option key={rotor.name} value={index}>
                      {rotor.name}
                    </option>
                  ))}
                </select>
              ))}
            </div>
          </Field>
          <Field label="初始位置（3 个字母）" inline>
            <Input value={positions} onChange={setPositions} placeholder="AAA" ariaLabel="初始位置" />
          </Field>
          <Field label="环设置（3 个字母）" inline>
            <Input value={rings} onChange={setRings} placeholder="AAA" ariaLabel="环设置" />
          </Field>
          <Field label="接线板（如 AV BS CG）" inline>
            <Input value={plugText} onChange={setPlugText} placeholder="AV BS CG" ariaLabel="接线板" />
          </Field>
        </div>
        <p className="faint" style={{ marginTop: 10 }}>
          非字母字符原样保留但不参与转动；每输入一个字母右转子先转，转到缺口时带动中转子，中转子到位时触发双步进。
        </p>
      </Panel>

      <Panel
        title="报文"
        action={
          <Button variant="ghost" onClick={() => copyText(output).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={3} placeholder="HELLOWORLD" />
        <div style={{ marginTop: 12 }}>
          <ResultBox value={output} rows={3} />
        </div>
      </Panel>

      <Panel title="为什么它被破了">
        <p className="faint" style={{ margin: 0, lineHeight: 1.7 }}>
          恩尼格玛永远不会把字母加密成自己，这条性质被用来排除大量候选；再加上操作员习惯性使用可预测的初始位置（如 AAA、生日），波兰与英国团队据此把密钥空间压到可枚举的规模。任何「结构可预测」的密钥，都等于自己交出一半安全。
        </p>
      </Panel>
    </ToolLayout>
  )
}
