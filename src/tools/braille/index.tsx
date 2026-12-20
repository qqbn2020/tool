import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

/** 各字符占用的点号（1–6），按布鲁耶盲文点阵约定编号 */
const LETTER_DOTS: Record<string, number[]> = {
  a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5], f: [1, 2, 4], g: [1, 2, 4, 5], h: [1, 2, 5],
  i: [2, 4], j: [2, 4, 5], k: [1, 3], l: [1, 2, 3], m: [1, 3, 4], n: [1, 3, 4, 5], o: [1, 3, 5],
  p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5], s: [2, 3, 4], t: [2, 3, 4, 5], u: [1, 3, 6],
  v: [1, 2, 3, 6], w: [2, 4, 5, 6], x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6],
  '1': [1], '2': [1, 2], '3': [1, 4], '4': [1, 4, 5], '5': [1, 5], '6': [1, 2, 4], '7': [1, 2, 4, 5],
  '8': [1, 2, 5], '9': [2, 4], '0': [2, 4, 5],
  ',': [2], ';': [2, 3], ':': [2, 5], '.': [2, 5, 6], '?': [2, 3, 6], '!': [2, 3, 5],
  '-': [3, 6], "'": [3], '(': [2, 3, 5, 6], ')': [2, 3, 5, 6], '/': [3, 4], '"': [2, 3, 6],
}

const CAPITAL = [6]
const NUMBER = [3, 4, 5, 6]

const cellOf = (dots: number[]): string => String.fromCharCode(0x2800 + dots.reduce((acc, dot) => acc | (1 << (dot - 1)), 0))

const DOTS_BY_CODE = new Map<number, string>()
for (const [char, dots] of Object.entries(LETTER_DOTS)) {
  DOTS_BY_CODE.set(dots.reduce((acc, dot) => acc | (1 << (dot - 1)), 0), char)
}

const toBraille = (text: string): string => {
  const cells: string[] = []
  let numberMode = false
  for (const char of text) {
    if (/[0-9]/.test(char)) {
      if (!numberMode) {
        cells.push(cellOf(NUMBER))
        numberMode = true
      }
      cells.push(cellOf(LETTER_DOTS[char]))
      continue
    }
    if (char === ' ') {
      cells.push('\u2800')
      numberMode = false
      continue
    }
    const lower = char.toLowerCase()
    if (/[a-z]/.test(lower)) {
      if (char !== lower) cells.push(cellOf(CAPITAL))
      cells.push(cellOf(LETTER_DOTS[lower]))
      numberMode = false
      continue
    }
    if (LETTER_DOTS[char]) {
      cells.push(cellOf(LETTER_DOTS[char]))
      numberMode = false
      continue
    }
    cells.push(cellOf(LETTER_DOTS['?']))
    numberMode = false
  }
  return cells.join('')
}

const fromBraille = (text: string): string => {
  const out: string[] = []
  let capital = false
  let number = false
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code < 0x2800 || code > 0x28ff) continue
    const bits = code - 0x2800
    if (bits === 0) {
      out.push(' ')
      number = false
      continue
    }
    if (bits === (1 << 5)) {
      capital = true
      continue
    }
    if (bits === NUMBER.reduce((acc, dot) => acc | (1 << (dot - 1)), 0)) {
      number = true
      continue
    }
    const mapped = DOTS_BY_CODE.get(bits)
    if (mapped === undefined) {
      out.push('�')
      continue
    }
    const isLetter = /[a-z]/.test(mapped)
    const isDigit = /[0-9]/.test(mapped)
    if (number && isLetter) out.push({ a: '1', b: '2', c: '3', d: '4', e: '5', f: '6', g: '7', h: '8', i: '9', j: '0' }[mapped] ?? mapped)
    else out.push(capital ? mapped.toUpperCase() : mapped)
    if (!isDigit) number = false
    capital = false
  }
  return out.join('')
}

export default function BrailleTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [raw, setRaw] = useState('ToolHub 2026')
  const toast = useToast()

  const output = useMemo(() => (mode === 'encode' ? toBraille(raw) : fromBraille(raw)), [raw, mode])

  return (
    <ToolLayout title="盲文转换" description="英文字母、数字、常用标点与 Unicode 盲文点字互转，自动补大写号与数字号">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '转盲文' },
              { value: 'decode', label: '盲文还原' },
            ]}
          />
        }
      >
        <TextBox
          value={raw}
          onChange={setRaw}
          rows={4}
          placeholder={mode === 'encode' ? '输入英文、数字与标点，例如 Hello 2026!' : '粘贴盲文字符，例如 ⠠⠓⠑⠇⠇⠕'}
        />
        <div className="row" style={{ marginTop: 12, gap: 10 }}>
          <Button variant="ghost" onClick={() => copyText(output).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
          <span className="faint" style={{ fontSize: 12.5, alignSelf: 'center' }}>
            采用英文一级盲文（Grade 1），不做缩写；中文字盲文需要额外字表，本工具不涉及
          </span>
        </div>
      </Panel>

      <Panel title="结果">
        <div className="mono" style={{ fontSize: 26, lineHeight: 1.6, letterSpacing: '0.12em', wordBreak: 'break-all', minHeight: 40 }}>
          {output || <span className="faint" style={{ fontSize: 14 }}>（空）</span>}
        </div>
        <Field label="Unicode 码位" >
          <span className="mono faint" style={{ fontSize: 12 }}>
            {Array.from(output)
              .map((char) => `U+${char.charCodeAt(0).toString(16).toUpperCase()}`)
              .join(' ')}
          </span>
        </Field>
      </Panel>

      <Panel title="对照表">
        <div className="mono" style={{ lineHeight: 1.9, fontSize: 15, wordBreak: 'break-all' }}>
          {'字母：'}
          {Array.from('abcdefghijklmnopqrstuvwxyz').map((char) => `${char}=${cellOf(LETTER_DOTS[char])} `)}
          {'\n数字（需前置数字号 ⠼）：'}
          {Array.from('1234567890').map((char) => `${char}=${cellOf(LETTER_DOTS[char])} `)}
          {'\n标点：'}
          {[',', ';', ':', '.', '?', '!', '-', "'", '(', ')', '/', '"'].map((char) => `${char}=${cellOf(LETTER_DOTS[char])} `)}
        </div>
      </Panel>
    </ToolLayout>
  )
}
