import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Range, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './caesar.module.css'

type Mode = 'encrypt' | 'decrypt'

function shiftText(text: string, shift: number): string {
  return Array.from(text)
    .map((char) => {
      const code = char.charCodeAt(0)
      if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + shift + 26) % 26) + 65)
      if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + shift + 26) % 26) + 97)
      // 顺带支持全角字母与希腊字母不处理，保持原样
      return char
    })
    .join('')
}

/** 简单的英文可读性打分：常见字母与空格词频越高越像明文 */
function score(text: string): number {
  const freq: Record<string, number> = { e: 12.7, t: 9.1, a: 8.2, o: 7.5, i: 7.0, n: 6.7, s: 6.3, h: 6.1, r: 6.0 }
  const lower = text.toLowerCase()
  let total = 0
  for (const char of lower) total += freq[char] ?? 0
  return total
}

const SAMPLE = 'Attack at dawn, bring 3 lanterns!'

export default function CaesarTool() {
  const [text, setText] = useState(SAMPLE)
  const [shift, setShift] = useState(3)
  const [mode, setMode] = useState<Mode>('encrypt')
  const toast = useToast()

  const effective = mode === 'encrypt' ? shift : -shift
  const output = useMemo(() => shiftText(text, effective), [text, effective])

  const cipher = mode === 'encrypt' ? output : text

  const brute = useMemo(() => {
    if (!text) return []
    const list = Array.from({ length: 25 }, (_, index) => {
      const candidate = shiftText(cipher, -(index + 1))
      return { shift: index + 1, text: candidate, score: score(candidate) }
    })
    const best = Math.max(...list.map((item) => item.score))
    return list.map((item) => ({ ...item, best: item.score === best }))
  }, [text, cipher])

  return (
    <ToolLayout
      title="凯撒密码"
      description="按固定位移替换字母，同时列出 1–25 全部位移结果，用字母频率自动标出最可能的明文"
    >
      <Panel
        title="原始文本"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setText(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setText('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={text} onChange={setText} rows={4} placeholder="输入要加密或解密的文本" />
        <div className={styles.controls}>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encrypt', label: '加密' },
              { value: 'decrypt', label: '解密' },
            ]}
          />
          <div className={styles.rangeRow}>
            <span className={styles.rangeLabel}>位移 {shift}</span>
            <Range value={shift} onChange={setShift} min={1} max={25} />
          </div>
        </div>
        <div className={styles.tips}>
          <span className="chip">只替换 A–Z / a–z，标点、数字与中文不变</span>
          <span className="chip">ROT13 就是位移 13</span>
        </div>
      </Panel>

      <Panel
        title={mode === 'encrypt' ? '加密结果' : '解密结果'}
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

      <Panel title="暴力枚举（对上方密文逐位移解密 1–25）">
        {brute.length === 0 ? (
          <div className="faint">输入文本后列出全部位移结果</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>位移</th>
                  <th>结果</th>
                </tr>
              </thead>
              <tbody>
                {brute.map((item) => (
                  <tr key={item.shift} className={item.best ? styles.bestRow : undefined}>
                    <td className="mono">{item.shift}</td>
                    <td className={styles.candidate}>
                      {item.text}
                      {item.best && <span className={styles.badge}>最可能</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
