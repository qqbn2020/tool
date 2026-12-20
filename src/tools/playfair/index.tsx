import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './playfair.module.css'

const ALPHABET = 'ABCDEFGHIKLMNOPQRSTUVWXYZ' // 去掉 J

function buildSquare(key: string): string[][] {
  const used: string[] = []
  for (const char of `${key}${ALPHABET}`.toUpperCase().replace(/J/g, 'I')) {
    if (/[A-Z]/.test(char) && !used.includes(char)) used.push(char)
  }
  const square: string[][] = []
  for (let row = 0; row < 5; row++) square.push(used.slice(row * 5, row * 5 + 5))
  return square
}

function position(square: string[][], char: string): [number, number] {
  for (let row = 0; row < 5; row++) {
    const col = square[row].indexOf(char)
    if (col >= 0) return [row, col]
  }
  return [0, 0]
}

function prepare(text: string): string[] {
  const letters = text.toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '')
  const pairs: string[] = []
  let index = 0
  while (index < letters.length) {
    const first = letters[index]
    let second = letters[index + 1]
    if (second === undefined) {
      pairs.push(`${first}X`)
      break
    }
    if (first === second) {
      pairs.push(`${first}X`)
      index += 1
    } else {
      pairs.push(`${first}${second}`)
      index += 2
    }
    if (index === letters.length - 1 && second === undefined) break
  }
  return pairs
}

function run(square: string[][], pairs: string[], encrypt: boolean): string {
  const shift = encrypt ? 1 : 4
  return pairs
    .map((pair) => {
      const [r1, c1] = position(square, pair[0])
      const [r2, c2] = position(square, pair[1])
      if (r1 === r2) return square[r1][(c1 + shift) % 5] + square[r2][(c2 + shift) % 5]
      if (c1 === c2) return square[(r1 + shift) % 5][c1] + square[(r2 + shift) % 5][c2]
      return square[r1][c2] + square[r2][c1]
    })
    .join(' ')
}

export default function PlayfairTool() {
  const [key, setKey] = useState('MONARCHY')
  const [text, setText] = useState('instruments')
  const [direction, setDirection] = useState<'enc' | 'dec'>('enc')
  const toast = useToast()

  const { square, output, pairs } = useMemo(() => {
    const grid = buildSquare(key)
    const prepared = prepare(text)
    return { square: grid, output: run(grid, prepared, direction === 'enc'), pairs: prepared }
  }, [key, text, direction])

  return (
    <ToolLayout title="普莱费尔密码" description="关键词生成 5×5 矩阵，双字母按同行右移、同列下移、矩形换列规则替换">
      <Panel
        title="关键词"
        action={
          <Segmented
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'enc', label: '加密' },
              { value: 'dec', label: '解密' },
            ]}
          />
        }
      >
        <Field label="关键词（J 自动并入 I）">
          <Input value={key} onChange={setKey} placeholder="MONARCHY" ariaLabel="关键词" />
        </Field>
      </Panel>

      <div className="grid2">
        <Panel title="5×5 矩阵">
          <div className={styles.square}>
            {square.flatMap((row, rowIndex) =>
              row.map((char, colIndex) => (
                <div key={`${rowIndex}-${colIndex}`} className={styles.cell}>
                  {char}
                </div>
              )),
            )}
          </div>
          <p className={styles.hint}>字母 I 同时代表 I 与 J</p>
        </Panel>

        <Panel
          title="文本与结果"
          action={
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
          }
        >
          <TextBox value={text} onChange={setText} rows={4} mono placeholder="输入文本，非字母自动忽略" />
          <div className={styles.out}>{output || '—'}</div>
          <p className={styles.hint}>分组：{pairs.join(' ') || '—'}</p>
        </Panel>
      </div>
    </ToolLayout>
  )
}
