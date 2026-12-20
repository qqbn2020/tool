import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const LETTERS: Record<string, string> = {
  A: 'Alfa',
  B: 'Bravo',
  C: 'Charlie',
  D: 'Delta',
  E: 'Echo',
  F: 'Foxtrot',
  G: 'Golf',
  H: 'Hotel',
  I: 'India',
  J: 'Juliett',
  K: 'Kilo',
  L: 'Lima',
  M: 'Mike',
  N: 'November',
  O: 'Oscar',
  P: 'Papa',
  Q: 'Quebec',
  R: 'Romeo',
  S: 'Sierra',
  T: 'Tango',
  U: 'Uniform',
  V: 'Victor',
  W: 'Whiskey',
  X: 'Xray',
  Y: 'Yankee',
  Z: 'Zulu',
}

const DIGITS: Record<string, string> = {
  '0': 'Zero',
  '1': 'One',
  '2': 'Two',
  '3': 'Three',
  '4': 'Four',
  '5': 'Five',
  '6': 'Six',
  '7': 'Seven',
  '8': 'Eight',
  '9': 'Nine',
}

const SYMBOLS: Record<string, string> = {
  ' ': '(space)',
  '.': 'Stop',
  ',': 'Comma',
  '-': 'Dash',
  '/': 'Slash',
  _: 'Underscore',
  '@': 'At',
  '+': 'Plus',
  '?': 'Question',
  '!': 'Exclamation',
}

const REVERSE = new Map<string, string>()
for (const [letter, word] of Object.entries(LETTERS)) REVERSE.set(word.toUpperCase(), letter)
for (const [digit, word] of Object.entries(DIGITS)) REVERSE.set(word.toUpperCase(), digit)
REVERSE.set('NINER', '9')
for (const [symbol, word] of Object.entries(SYMBOLS)) if (!REVERSE.has(word.toUpperCase())) REVERSE.set(word.toUpperCase(), symbol)

const encode = (text: string): string => {
  const parts: string[] = []
  for (const char of text.toUpperCase()) {
    if (LETTERS[char]) parts.push(LETTERS[char])
    else if (DIGITS[char]) parts.push(DIGITS[char])
    else if (SYMBOLS[char]) parts.push(SYMBOLS[char])
    else parts.push(`[${char}]`)
  }
  return parts.join(' ')
}

const decode = (text: string): string => {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => REVERSE.get(word.toUpperCase()) ?? `?${word}?`)
    .join('')
}

export default function NatoTool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [raw, setRaw] = useState('ToolHub 2026')
  const toast = useToast()

  const out = useMemo(() => (mode === 'encode' ? encode(raw) : decode(raw)), [mode, raw])

  return (
    <ToolLayout title="NATO 音标字母" description="电话里念验证码、报车牌、喊型号，用通话字母念清楚比重复三遍管用">
      <Panel
        title="输入"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'encode' | 'decode')}
            options={[
              { value: 'encode', label: '字母 → 单词' },
              { value: 'decode', label: '单词 → 字母' },
            ]}
          />
        }
      >
        <Field label={mode === 'encode' ? '原文' : '单词串'} hint={mode === 'encode' ? '忽略大小写' : '空格分隔，大小写不敏感'}>
          <TextBox value={raw} onChange={setRaw} rows={3} placeholder={mode === 'encode' ? 'ABC123' : 'Alfa Bravo Charlie'} />
        </Field>
        <div className="row" style={{ marginTop: 12 }}>
          <Button variant="ghost" onClick={() => copyText(out).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        <ResultBox value={out} rows={4} />
        <p className="faint" style={{ marginTop: 10 }}>
          9 在航空通话里习惯读 Niner（避免和德语 nein 混淆），解码时两种写法都认。
        </p>
      </Panel>

      <Panel title="对照表">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 70 }}>字母</th>
              <th style={{ width: 130 }}>读法</th>
              <th style={{ width: 70 }}>字母</th>
              <th style={{ width: 130 }}>读法</th>
              <th style={{ width: 70 }}>数字</th>
              <th>读法</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 13 }, (_, row) => {
              const left = String.fromCharCode(65 + row)
              const right = String.fromCharCode(78 + row)
              const digit = String(row)
              return (
                <tr key={left}>
                  <td className="mono">{left}</td>
                  <td>{LETTERS[left]}</td>
                  <td className="mono">{right}</td>
                  <td>{LETTERS[right]}</td>
                  <td className="mono">{digit}</td>
                  <td className="faint">{DIGITS[digit]}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
