import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './bacon.module.css'

type Alphabet = '24' | '26'

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

const toBits = (value: number): string => value.toString(2).padStart(5, '0').replace(/0/g, 'A').replace(/1/g, 'B')

const ABC24 = 'ABCDEFGHIKLMNOPQRSTUWXYZ'

const encode = (text: string, alphabet: Alphabet): string =>
  text
    .toUpperCase()
    .split('')
    .map((char) => {
      const normalized =
        alphabet === '24' ? char.replace('J', 'I').replace('V', 'U') : char
      const index = alphabet === '24' ? ABC24.indexOf(normalized) : ABC.indexOf(normalized)
      return index >= 0 ? toBits(index) : null
    })
    .filter((item): item is string => item !== null)
    .join(' ')

const decode = (text: string, alphabet: Alphabet): string => {
  const groups = text.toUpperCase().match(/[AB]{5}/g)
  if (!groups) return ''
  return groups
    .map((group) => {
      const index = parseInt(group.replace(/A/g, '0').replace(/B/g, '1'), 2)
      if (alphabet === '24') return index < 24 ? ABC24[index] : '?'
      return index < 26 ? ABC[index] : '?'
    })
    .join('')
}

export default function BaconTool() {
  const [input, setInput] = useState('TOOLHUB')
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  const [alphabet, setAlphabet] = useState<Alphabet>('26')
  const toast = useToast()

  const output = useMemo(
    () => (direction === 'encode' ? encode(input, alphabet) : decode(input, alphabet)),
    [input, direction, alphabet],
  )

  return (
    <ToolLayout title="培根密码" description="把每个字母写成五位 A/B 序列，解出来也支持">
      <Panel
        title="转换方向"
        action={
          <Segmented
            value={alphabet}
            onChange={setAlphabet}
            options={[
              { value: '26', label: '26 字母表' },
              { value: '24', label: '24 字母表（I=J, U=V）' },
            ]}
          />
        }
      >
        <Segmented
          value={direction}
          onChange={setDirection}
          options={[
            { value: 'encode', label: '明文 → A/B 编码' },
            { value: 'decode', label: 'A/B 编码 → 明文' },
          ]}
        />
        <div className={styles.grid}>
          <TextBox
            value={input}
            onChange={setInput}
            rows={6}
            mono
            placeholder={direction === 'encode' ? '输入英文字母' : '输入 ABABB ABAAB 之类的编码'}
          />
          <div className={styles.outBox}>
            <div className={styles.outHeader}>
              <span>输出</span>
              <Button
                variant="ghost"
                disabled={!output}
                onClick={async () => {
                  if (await copyText(output)) toast('已复制', 'success')
                  else toast('复制失败', 'error')
                }}
              >
                复制
              </Button>
            </div>
            <pre className={styles.out}>{output || '—'}</pre>
          </div>
        </div>
        <p className={styles.hint}>
          A=0、B=1，五位二进制对应字母序号；24 字母表中 I/J 合并、U/V 合并，解码时统一还原为 I 与 U。
        </p>
      </Panel>
    </ToolLayout>
  )
}
