import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './morse.module.css'

type Mode = 'encode' | 'decode'

const TABLE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
  ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-',
  '"': '.-..-.', $: '...-..-', '@': '.--.-.',
}

const REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(TABLE).map(([char, code]) => [code, char]),
)

const SAMPLE = 'SOS Help!'

function encode(text: string, letterSep: string, wordSep: string): string {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      Array.from(word.toUpperCase())
        .map((char) => TABLE[char] ?? '')
        .filter(Boolean)
        .join(letterSep),
    )
    .filter(Boolean)
    .join(wordSep)
}

function decode(text: string): string {
  const normalized = text.replace(/[·・]/g, '.').replace(/[—–_]/g, '-')
  const words = normalized.split(/\s*\/\s*|\s{3,}/).filter(Boolean)
  return words
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => REVERSE[code] ?? '?')
        .join(''),
    )
    .join(' ')
}

export default function MorseTool() {
  const [mode, setMode] = useState<Mode>('encode')
  const [text, setText] = useState(SAMPLE)
  const [letterSep, setLetterSep] = useState(' ')
  const [wordSep, setWordSep] = useState(' / ')
  const toast = useToast()

  const output = useMemo(() => {
    if (!text.trim()) return ''
    return mode === 'encode' ? encode(text, letterSep, wordSep) : decode(text)
  }, [text, mode, letterSep, wordSep])

  return (
    <ToolLayout
      title="摩斯电码转换"
      description="文字与点划电码互转，字母间、词间分隔符可自定义，支持常用标点"
    >
      <Panel
        title={mode === 'encode' ? '文字' : '摩斯电码'}
        action={
          <div className="row">
            <Button
              variant="ghost"
              onClick={() => setText(mode === 'encode' ? SAMPLE : '... --- ... / .... . .-.. .--.')}
            >
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setText('')}>
              清空
            </Button>
          </div>
        }
      >
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'encode', label: '文字 → 电码' },
            { value: 'decode', label: '电码 → 文字' },
          ]}
        />
        <div className={styles.spacer} />
        <TextBox
          value={text}
          onChange={setText}
          rows={5}
          placeholder={mode === 'encode' ? '例如 SOS Help' : '例如 ... --- ... / .... . .-.. .--.'}
        />
        {mode === 'encode' && (
          <div className={styles.seps}>
            <label className={styles.sepField}>
              <span>字母分隔</span>
              <input
                className={styles.sepInput}
                value={letterSep}
                onChange={(event) => setLetterSep(event.target.value)}
                aria-label="字母分隔符"
              />
            </label>
            <label className={styles.sepField}>
              <span>词分隔</span>
              <input
                className={styles.sepInput}
                value={wordSep}
                onChange={(event) => setWordSep(event.target.value)}
                aria-label="词分隔符"
              />
            </label>
          </div>
        )}
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!output}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <div className={styles.result}>{output || '—'}</div>
      </Panel>

      <Panel title="对照表">
        <div className={styles.tableWrap}>
          <div className={styles.codes}>
            {Object.entries(TABLE).map(([char, code]) => (
              <div key={char} className={styles.codeItem}>
                <span className={styles.char}>{char}</span>
                <span className={styles.code}>{code}</span>
              </div>
            ))}
          </div>
        </div>
      </Panel>
    </ToolLayout>
  )
}
