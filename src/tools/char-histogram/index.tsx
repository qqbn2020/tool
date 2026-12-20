import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Unit = 'count' | 'ratio'

export default function CharHistogramTool() {
  const [input, setInput] = useState('the quick brown fox jumps over the lazy dog\nthe dog barks and the fox runs away')
  const [unit, setUnit] = useState<Unit>('count')
  const [top, setTop] = useState('20')
  const [ignoreSpace, setIgnoreSpace] = useState(true)
  const toast = useToast()

  const result = useMemo(() => {
    const chars = Array.from(input)
    const map = new Map<string, number>()
    let total = 0
    for (const ch of chars) {
      if (ignoreSpace && /\s/.test(ch)) continue
      const key = ch
      map.set(key, (map.get(key) ?? 0) + 1)
      total++
    }
    const list = [...map.entries()].map(([ch, count]) => ({ ch, count }))
    list.sort((a, b) => (b.count - a.count) || a.ch.localeCompare(b.ch))
    const limit = Math.max(5, Math.min(60, Number(top) || 20))
    const shown = list.slice(0, limit)
    const max = shown[0]?.count ?? 1
    const width = 28
    const bars = shown.map(s => ({
      ...s,
      pct: total > 0 ? (s.count / total) * 100 : 0,
      bar: '█'.repeat(Math.max(1, Math.round((s.count / max) * width))),
    }))
    const unique = list.length
    const hapax = list.filter(l => l.count === 1).length
    return { chars: chars.length, total, unique, hapax, bars, limit, list }
  }, [input, unit, top, ignoreSpace])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`总字符 ${result.chars}（参与统计 ${result.total}），不同字符 ${result.unique} 个`)
    lines.push(`只出现 1 次的字符：${result.hapax} 个`)
    lines.push('')
    lines.push('字符\t次数\t占比\t直方图')
    for (const b of result.bars) {
      const label = b.ch === ' ' ? '␠' : b.ch === '\t' ? '⇥' : b.ch === '\n' ? '⏎' : b.ch
      lines.push(`${label}\t${b.count}\t${b.pct.toFixed(2)}%\t${b.bar}`)
    }
    if (result.list.length > result.limit) lines.push(`... 其余 ${result.list.length - result.limit} 个字符省略`)
    return lines.join('\n')
  }, [result])

  return (
    <ToolLayout title="字符频率直方图" description="统计每个字符出现的次数，用方块字符画出直方图并给出占比。">
      <Panel title="统计口径">
        <Segmented
          value={unit}
          onChange={v => setUnit(v as Unit)}
          options={[
            { value: 'count', label: '按次数' },
            { value: 'ratio', label: '按占比' },
          ]}
        />
        <div className="grid2" style={{ marginTop: 10 }}>
          <Field label="显示前 N 个字符" hint="5 – 60">
            <Input value={top} onChange={setTop} type="number" min={5} max={60} ariaLabel="显示数量" />
          </Field>
          <Field label="空白字符">
            <Button variant={ignoreSpace ? 'primary' : 'ghost'} onClick={() => setIgnoreSpace(v => !v)}>
              {ignoreSpace ? '已忽略空格与换行' : '包含空格与换行'}
            </Button>
          </Field>
        </div>
      </Panel>

      <Panel title="文本">
        <TextBox value={input} onChange={setInput} rows={8} />
      </Panel>

      <Panel title="统计">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip mono">{result.chars} 字符</span>
          <span className="chip chip-ok mono">{result.unique} 种不同字符</span>
          <span className="chip mono">单次出现 {result.hapax}</span>
        </div>
      </Panel>

      <Panel title="直方图">
        <div className="stack mono" style={{ fontSize: 13 }}>
          {result.bars.map(b => (
            <div key={b.ch} className="row" style={{ gap: 8, alignItems: 'center' }}>
              <span style={{ width: 22, textAlign: 'center' }}>
                {b.ch === ' ' ? '␠' : b.ch === '\t' ? '⇥' : b.ch === '\n' ? '⏎' : b.ch}
              </span>
              <span className="faint" style={{ width: 64, textAlign: 'right' }}>
                {unit === 'count' ? b.count : `${b.pct.toFixed(1)}%`}
              </span>
              <span style={{ color: 'var(--accent)' }}>{b.bar}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="文本结果"
        action={
          <Button
            onClick={() => {
              void copyText(text)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text} rows={18} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>按 Unicode 码点统计，一个 emoji 可能由多个码点组成，会被拆成多个字符。</li>
          <li>最长的柱子固定为 28 格，其余按比例缩放，便于一眼看出分布形状。</li>
          <li>「只出现 1 次」的字符数可用于评估文本的字符多样性，值越高越接近随机串。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
