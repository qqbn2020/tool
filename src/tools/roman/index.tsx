import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './roman.module.css'

type Mode = 'toRoman' | 'toNumber'

const TABLE: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
]

const VALUES: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }

function toRoman(value: number): string {
  let rest = value
  let out = ''
  for (const [amount, symbol] of TABLE) {
    while (rest >= amount) {
      out += symbol
      rest -= amount
    }
  }
  return out
}

function toNumber(input: string): { value: number; steps: string[] } {
  const text = input.trim().toUpperCase()
  if (!/^[IVXLCDM]+$/.test(text)) throw new Error('只允许 I、V、X、L、C、D、M')
  let total = 0
  const steps: string[] = []
  for (let index = 0; index < text.length; index++) {
    const current = VALUES[text[index]]
    const next = VALUES[text[index + 1]] ?? 0
    if (current < next) {
      total -= current
      steps.push(`${text[index]}(${current}) < ${text[index + 1]}(${next}) → 减 ${current}`)
    } else {
      total += current
      steps.push(`${text[index]}(${current}) → 加 ${current}`)
    }
  }
  if (total < 1 || total > 3999) throw new Error(`结果 ${total} 超出 1–3999 表示范围`)
  if (toRoman(total) !== text) throw new Error(`不是规范的罗马数字写法，${total} 的标准写法是 ${toRoman(total)}`)
  return { value: total, steps }
}

const SAMPLES = ['2026', 'MCMXCIV', '3999', 'XLII']

export default function RomanTool() {
  const [mode, setMode] = useState<Mode>('toRoman')
  const [input, setInput] = useState('2026')
  const toast = useToast()

  const { output, detail, error } = useMemo(() => {
    try {
      if (mode === 'toRoman') {
        const text = input.trim()
        if (!/^\d+$/.test(text)) throw new Error('请输入正整数')
        const value = Number(text)
        if (value < 1 || value > 3999) throw new Error('仅支持 1–3999')
        const roman = toRoman(value)
        return {
          output: roman,
          detail: [`${value} = ${roman}`, `长度 ${roman.length} 个字符`],
          error: '',
        }
      }
      const { value, steps } = toNumber(input)
      return { output: String(value), detail: steps, error: '' }
    } catch (err) {
      return { output: '', detail: [], error: err instanceof Error ? err.message : '转换失败' }
    }
  }, [mode, input])

  return (
    <ToolLayout
      title="罗马数字转换"
      description="1–3999 的数字与罗马数字互转，反向时校验写法是否规范并展示逐位加减过程"
    >
      <Panel
        title={mode === 'toRoman' ? '阿拉伯数字' : '罗马数字'}
        action={
          <Segmented
            value={mode}
            onChange={(next) => {
              setMode(next)
              setInput(next === 'toRoman' ? '2026' : 'MCMXCIV')
            }}
            options={[
              { value: 'toRoman', label: '数字 → 罗马' },
              { value: 'toNumber', label: '罗马 → 数字' },
            ]}
          />
        }
      >
        <Input
          value={input}
          onChange={setInput}
          placeholder={mode === 'toRoman' ? '例如 2026' : '例如 MCMXCIV'}
          ariaLabel="输入内容"
        />
        <div className={styles.chips}>
          {SAMPLES.map((sample) => (
            <button key={sample} type="button" className="chip" onClick={() => setInput(sample)}>
              {sample}
            </button>
          ))}
        </div>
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
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.result}>{output}</div>
        )}
        {detail.length > 0 && (
          <div className={styles.detail}>
            {detail.map((item, index) => (
              <div key={`${item}-${index}`}>{item}</div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="常用对照">
        <div className={styles.table}>
          {TABLE.map(([value, symbol]) => (
            <div key={symbol} className={styles.pair}>
              <span className={styles.symbol}>{symbol}</span>
              <span className={styles.number}>{value}</span>
            </div>
          ))}
        </div>
      </Panel>
    </ToolLayout>
  )
}
