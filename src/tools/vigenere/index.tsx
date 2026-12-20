import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './vigenere.module.css'

type Mode = 'encrypt' | 'decrypt'

const keyShifts = (key: string): number[] => {
  const letters = Array.from(key.toUpperCase()).filter((char) => /[A-Z]/.test(char))
  return letters.map((char) => char.charCodeAt(0) - 65)
}

function transform(text: string, key: string, mode: Mode): string {
  const shifts = keyShifts(key)
  if (shifts.length === 0) return text
  let index = 0
  return Array.from(text)
    .map((char) => {
      const code = char.charCodeAt(0)
      const isUpper = code >= 65 && code <= 90
      const isLower = code >= 97 && code <= 122
      if (!isUpper && !isLower) return char
      const shift = shifts[index % shifts.length]
      index++
      const base = isUpper ? 65 : 97
      const offset = code - base
      const next = mode === 'encrypt' ? (offset + shift) % 26 : (offset - shift + 26) % 26
      return String.fromCharCode(next + base)
    })
    .join('')
}

const SAMPLE_TEXT = 'Meet me at the north gate at 9pm'
const SAMPLE_KEY = 'LEMON'

export default function VigenereTool() {
  const [text, setText] = useState(SAMPLE_TEXT)
  const [key, setKey] = useState(SAMPLE_KEY)
  const [mode, setMode] = useState<Mode>('encrypt')
  const toast = useToast()

  const output = useMemo(() => transform(text, key, mode), [text, key, mode])

  const keyStream = useMemo(() => {
    const shifts = keyShifts(key)
    if (shifts.length === 0) return ''
    const letters = Array.from(text).filter((char) => /[A-Za-z]/.test(char))
    return letters
      .slice(0, 60)
      .map((_, index) => String.fromCharCode(shifts[index % shifts.length] + 65))
      .join('')
  }, [text, key])

  const keyValid = keyShifts(key).length > 0

  return (
    <ToolLayout
      title="维吉尼亚密码"
      description="关键词驱动多表替换，每个字母按密钥循环位移；字母外字符原位保留，可逆运算"
    >
      <Panel
        title="参数"
        action={
          <div className="row">
            <Button
              variant="ghost"
              onClick={() => {
                setText(SAMPLE_TEXT)
                setKey(SAMPLE_KEY)
              }}
            >
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setText('')}>
              清空文本
            </Button>
          </div>
        }
      >
        <div className={styles.topRow}>
          <Input value={key} onChange={setKey} placeholder="关键词，仅字母参与，如 LEMON" ariaLabel="关键词" />
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encrypt', label: '加密' },
              { value: 'decrypt', label: '解密' },
            ]}
          />
        </div>
        <TextBox value={text} onChange={setText} rows={5} placeholder="输入要处理的文本" />
        {!keyValid && <div className={styles.warn}>关键词至少需要包含一个英文字母</div>}
        {keyStream && (
          <div className={styles.stream}>
            <span className={styles.streamLabel}>密钥流（前 60 个字母）</span>
            <span className={styles.streamValue}>{keyStream}</span>
          </div>
        )}
      </Panel>

      <Panel
        title={mode === 'encrypt' ? '密文' : '明文'}
        action={
          <Button
            disabled={!output || !keyValid}
            onClick={async () => {
              if (await copyText(output)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <div className={styles.result}>{keyValid ? output || '—' : '—'}</div>
        <div className={styles.tips}>
          <span className="chip">位移 = 密钥字母序号（A=0，B=1 …）</span>
          <span className="chip">密钥循环使用，遇到非字母字符不消耗密钥</span>
        </div>
      </Panel>
    </ToolLayout>
  )
}
