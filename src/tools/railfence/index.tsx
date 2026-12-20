import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './railfence.module.css'

type Mode = 'zigzag' | 'group'

const buildPattern = (length: number, rails: number): number[] => {
  if (rails <= 1) return new Array(length).fill(0)
  const pattern: number[] = []
  let rail = 0
  let step = 1
  for (let index = 0; index < length; index++) {
    pattern.push(rail)
    if (rail + step < 0 || rail + step >= rails) step = -step
    rail += step
  }
  return pattern
}

const zigzagEncrypt = (text: string, rails: number): { cipher: string; rows: string[] } => {
  const pattern = buildPattern(text.length, rails)
  const rows: string[] = new Array(rails).fill('')
  text.split('').forEach((char, index) => {
    rows[pattern[index]] += char
  })
  return { cipher: rows.join(''), rows }
}

const zigzagDecrypt = (text: string, rails: number): string => {
  const pattern = buildPattern(text.length, rails)
  const counts = new Array(rails).fill(0)
  pattern.forEach((rail) => {
    counts[rail] += 1
  })
  const rows: string[] = []
  let cursor = 0
  for (let rail = 0; rail < rails; rail++) {
    rows.push(text.slice(cursor, cursor + counts[rail]))
    cursor += counts[rail]
  }
  const pointers = new Array(rails).fill(0)
  return pattern
    .map((rail) => {
      const char = rows[rail][pointers[rail]] ?? ''
      pointers[rail] += 1
      return char
    })
    .join('')
}

const groupEncrypt = (text: string, rails: number): { cipher: string; rows: string[] } => {
  const size = Math.ceil(text.length / rails)
  const rows: string[] = []
  for (let index = 0; index < rails; index++) rows.push(text.slice(index * size, (index + 1) * size))
  return { cipher: rows.join(''), rows }
}

const groupDecrypt = (text: string, rails: number): string => {
  const size = Math.ceil(text.length / rails)
  const rows: string[] = []
  for (let index = 0; index < rails; index++) rows.push(text.slice(index * size, (index + 1) * size))
  let result = ''
  for (let column = 0; column < size; column++) {
    for (let row = 0; row < rails; row++) result += rows[row][column] ?? ''
  }
  return result
}

export default function RailFenceTool() {
  const [input, setInput] = useState('WEAREDISCOVEREDFLEEATONCE')
  const [rails, setRails] = useState('3')
  const [mode, setMode] = useState<Mode>('zigzag')
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  const toast = useToast()

  const { output, rows, error } = useMemo(() => {
    const count = Number(rails)
    if (!Number.isInteger(count) || count < 2 || count > 20) {
      return { output: '', rows: [] as string[], error: '轨数需是 2–20 的整数' }
    }
    const text = input.replace(/[\r\n]+/g, '')
    if (!text) return { output: '', rows: [], error: '' }
    if (direction === 'encode') {
      const result = mode === 'zigzag' ? zigzagEncrypt(text, count) : groupEncrypt(text, count)
      return { output: result.cipher, rows: result.rows, error: '' }
    }
    const plain = mode === 'zigzag' ? zigzagDecrypt(text, count) : groupDecrypt(text, count)
    return { output: plain, rows: [], error: '' }
  }, [input, rails, mode, direction])

  return (
    <ToolLayout title="栅栏密码" description="之字形（标准 Rail Fence）与分组式两种排列，加密解密都支持">
      <Panel
        title="参数"
        action={
          <Segmented
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'encode', label: '加密' },
              { value: 'decode', label: '解密' },
            ]}
          />
        }
      >
        <div className={styles.toolbar}>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'zigzag', label: '之字形' },
              { value: 'group', label: '分组式' },
            ]}
          />
          <Field label="轨数" inline>
            <Input value={rails} onChange={setRails} type="number" min={2} max={20} ariaLabel="轨数" />
          </Field>
        </div>
        <div className={styles.grid}>
          <TextBox value={input} onChange={setInput} rows={6} mono placeholder="输入文本" />
          <div className={styles.outBox}>
            <div className={styles.outHeader}>
              <span>结果</span>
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
        {error && <div className={styles.error}>{error}</div>}
      </Panel>

      {rows.length > 0 && (
        <Panel title="排列过程">
          <div className={styles.rails}>
            {rows.map((row, index) => (
              <div key={index} className={styles.rail}>
                <span className={styles.railIndex}>{index + 1}</span>
                <span className={styles.railText}>{row || '（空）'}</span>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </ToolLayout>
  )
}
