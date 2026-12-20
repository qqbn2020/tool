import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ALPHABET = 'ABCDEFGHIKLMNOPQRSTUVWXYZ' // I/J 合并

const buildSquare = (keyword: string): string[] => {
  const seen = new Set<string>()
  const letters: string[] = []
  const push = (char: string) => {
    const normalized = char === 'J' ? 'I' : char
    if (!/[A-Z]/.test(normalized) || seen.has(normalized)) return
    seen.add(normalized)
    letters.push(normalized)
  }
  for (const char of keyword.toUpperCase()) push(char)
  for (const char of ALPHABET) push(char)
  return letters.slice(0, 25)
}

export default function PolybiusTool() {
  const [keyword, setKeyword] = useState('KEYWORD')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [text, setText] = useState('Polybius 2026')
  const [code, setCode] = useState('35 34 23 12 24 14 15 44')
  const toast = useToast()

  const square = useMemo(() => buildSquare(keyword), [keyword])

  const encoded = useMemo(() => {
    const out: string[] = []
    for (const char of text.toUpperCase()) {
      if (char === 'J') {
        out.push('24')
        continue
      }
      const index = square.indexOf(char)
      if (index === -1) continue
      out.push(`${Math.floor(index / 5) + 1}${(index % 5) + 1}`)
    }
    return out.join(' ')
  }, [text, square])

  const decoded = useMemo(() => {
    const pairs = code.replace(/[^1-5]/g, '')
    let out = ''
    let unknown = 0
    for (let index = 0; index + 1 < pairs.length + 1; index += 2) {
      const row = Number(pairs[index])
      const col = Number(pairs[index + 1])
      if (!row || !col) break
      const char = square[(row - 1) * 5 + (col - 1)]
      if (!char) unknown += 1
      else out += char
    }
    return { text: out, unknown }
  }, [code, square])

  return (
    <ToolLayout title="波利比奥斯方阵" description="字母换成行号列号的两位数坐标，字母频率还在，但字符形态全被抹平了">
      <Panel
        title="方阵"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: '文本 → 坐标' },
              { value: 'decode', label: '坐标 → 文本' },
            ]}
          />
        }
      >
        <Field label="关键词" hint="关键词先去重排在前，剩余字母按字母序补齐；I 与 J 共用一个格子">
          <Input value={keyword} onChange={setKeyword} placeholder="KEYWORD" ariaLabel="关键词" />
        </Field>
        <table className="data-table" style={{ marginTop: 12, textAlign: 'center' }}>
          <thead>
            <tr>
              <th style={{ width: 40 }} />
              {[1, 2, 3, 4, 5].map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4].map((row) => (
              <tr key={row}>
                <td className="faint">{row + 1}</td>
                {[0, 1, 2, 3, 4].map((col) => (
                  <td key={col} className="mono" style={{ fontSize: 15 }}>
                    {square[row * 5 + col]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {mode === 'encode' ? (
        <>
          <Panel
            title="原文"
            action={
              <Button variant="ghost" onClick={() => copyText(encoded).then((ok) => toast(ok ? '已复制坐标' : '复制失败', ok ? 'success' : 'error'))}>
                复制结果
              </Button>
            }
          >
            <Field label="文本" hint="非字母字符会被丢弃">
              <TextBox value={text} onChange={setText} rows={3} placeholder="Polybius 2026" />
            </Field>
            <div className="mono" style={{ marginTop: 12, fontSize: 14, wordBreak: 'break-all', lineHeight: 1.9 }}>{encoded || '（无字母）'}</div>
          </Panel>
        </>
      ) : (
        <Panel title="坐标">
          <Field label="两位一组（1–5）" hint="例如 35 34 23，非 1–5 字符会被忽略">
            <TextBox value={code} onChange={setCode} rows={3} placeholder="35 34 23 12" />
          </Field>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr>
                <td style={{ width: 140 }}>还原文本</td>
                <td className="mono">{decoded.text || '—'}</td>
              </tr>
              <tr>
                <td>越界坐标</td>
                <td className="mono">{decoded.unknown} 个</td>
              </tr>
            </tbody>
          </table>
        </Panel>
      )}
    </ToolLayout>
  )
}
