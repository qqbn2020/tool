import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'

// 敲击码方阵（C 与 K 合并，共 25 格）
const GRID = ['A', 'B', 'C/K', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']

const letterToPair = (letter: string): string | null => {
  const normalized = letter === 'K' ? 'C/K' : letter
  const index = GRID.indexOf(normalized)
  if (index < 0) return null
  const row = Math.floor(index / 5) + 1
  const col = (index % 5) + 1
  return `${'.'.repeat(row)} ${'.'.repeat(col)}`
}

const pairToLetter = (row: number, col: number): string | null => {
  if (row < 1 || row > 5 || col < 1 || col > 5) return null
  return GRID[(row - 1) * 5 + (col - 1)]
}

type Mode = 'encode' | 'decode'
type Style = 'dots' | 'numbers'

export default function TapCodeTool() {
  const [mode, setMode] = useState<Mode>('encode')
  const [style, setStyle] = useState<Style>('dots')
  const [input, setInput] = useState('HELLO WORLD')

  const out = useMemo(() => {
    if (mode === 'encode') {
      const letters = input.toUpperCase().replace(/[^A-Z ]/g, '').split('')
      const groups: string[] = []
      let skipped = 0
      letters.forEach((letter) => {
        if (letter === ' ') {
          groups.push('/')
          return
        }
        const pair = letterToPair(letter)
        if (!pair) {
          skipped += 1
          return
        }
        const [rowDots, colDots] = pair.split(' ')
        if (style === 'dots') groups.push(`${rowDots}·${colDots}`)
        else groups.push(`${rowDots.length}-${colDots.length}`)
      })
      const text = groups.join(' ')
      return { text, skipped, note: `${letters.filter((l) => l !== ' ').length - skipped} 个字母` }
    }

    // 解码：支持 . / - / 数字对，组之间用空格、逗号或斜杠分隔
    const tokens = input
      .replace(/\//g, ' / ')
      .split(/[\s,，;；|\n]+/)
      .filter(Boolean)
    const decoded: string[] = []
    let bad = 0
    tokens.forEach((token) => {
      if (token === '/') {
        decoded.push(' ')
        return
      }
      const nums = token.match(/^(\d)[-:.](\d)$/)
      if (nums) {
        const letter = pairToLetter(Number(nums[1]), Number(nums[2]))
        if (letter) decoded.push(letter.replace('C/K', 'K'))
        else bad += 1
        return
      }
      const dots = token.split(/[-:.]/)
      if (dots.length === 2 && dots.every((part) => /^[.·•]+$/.test(part) || part === '')) {
        const letter = pairToLetter(dots[0].length, dots[1].length)
        if (letter) decoded.push(letter.replace('C/K', 'K'))
        else bad += 1
        return
      }
      // 纯点串：两个连续的点组被空格拆开时无法判断，计为失败
      if (/^[.·•]+$/.test(token)) {
        bad += 1
        return
      }
      bad += 1
    })
    return { text: decoded.join(''), skipped: bad, note: `${decoded.length} 个字符` }
  }, [input, mode, style])

  return (
    <ToolLayout title="敲击码转换" description="战俘用敲墙次数传信的老办法：字母落在 5×5 方阵，第一段点数表行、第二段表列，C 与 K 共用一格">
      <Panel title="模式">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as Mode)}
            options={[
              { value: 'encode', label: '字母 → 敲击' },
              { value: 'decode', label: '敲击 → 字母' },
            ]}
          />
          {mode === 'encode' && (
            <Segmented
              value={style}
              onChange={(value) => setStyle(value as Style)}
              options={[
                { value: 'dots', label: '点（·）' },
                { value: 'numbers', label: '数字（行-列）' },
              ]}
            />
          )}
          <div className="chip mono">{out.note}{out.skipped ? ` · 忽略 ${out.skipped}` : ''}</div>
        </div>
      </Panel>

      <Panel title={mode === 'encode' ? '明文' : '敲击序列'}>
        <Field
          label={mode === 'encode' ? '输入字母' : '输入点或数字'}
          hint={mode === 'encode' ? '空格会转成斜杠分隔' : '例：.·... .·.. 或 2-3 2-1，斜杠代表空格'}
        >
          <TextBox value={input} onChange={setInput} rows={4} />
        </Field>
      </Panel>

      <Panel title="结果">
        <ResultBox value={out.text || '（空）'} rows={5} />
      </Panel>

      <Panel title="5×5 方阵">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>—</th>
              {[1, 2, 3, 4, 5].map((col) => (
                <th key={col} className="mono">列 {col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map((row) => (
              <tr key={row}>
                <td className="mono faint">行 {row}</td>
                {[1, 2, 3, 4, 5].map((col) => (
                  <td key={col} className="mono">{pairToLetter(row, col)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          因为只有 25 格，字母 C 与 K 合并；若要区分，通常约定 K 用 C 的位置并在电文末尾标注。
        </p>
      </Panel>
    </ToolLayout>
  )
}
