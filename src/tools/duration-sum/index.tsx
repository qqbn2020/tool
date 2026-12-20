import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const SAMPLE = `1h20m
45m
2:30
1:05:00`

// 支持 1h20m / 45m / 2:30 / 01:05:00 / 90 秒
const parseDuration = (raw: string): number | null => {
  const text = raw.trim().toLowerCase()
  if (!text) return null
  const hms = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(text)
  if (hms) {
    const first = Number(hms[1])
    const second = Number(hms[2])
    const third = hms[3] === undefined ? null : Number(hms[3])
    if (third === null) return first * 3600 + second * 60
    return first * 3600 + second * 60 + third
  }
  const hm = /^(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(?:(\d+(?:\.\d+)?)s))?$/.exec(text)
  if (hm && (hm[1] || hm[2] || hm[3])) {
    return Number(hm[1] ?? 0) * 3600 + Number(hm[2] ?? 0) * 60 + Number(hm[3] ?? 0)
  }
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text) * 60
  return null
}

const formatHMS = (seconds: number) => {
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function DurationSumTool() {
  const [text, setText] = useState(SAMPLE)
  const [mode, setMode] = useState<'sum' | 'diff'>('sum')
  const [unit, setUnit] = useState<'minutes' | 'hours'>('minutes')
  const toast = useToast()

  const parsed = useMemo(() => {
    const rows: Array<{ raw: string; seconds: number | null }> = []
    for (const line of text.split('\n')) {
      if (!line.trim()) continue
      rows.push({ raw: line.trim(), seconds: parseDuration(line) })
    }
    return rows
  }, [text])

  const total = parsed.reduce((sum, row) => sum + (row.seconds ?? 0), 0)
  const invalid = parsed.filter(row => row.seconds === null)

  const text2 = useMemo(() => {
    const lines: string[] = []
    lines.push('逐项解析：')
    for (const row of parsed) {
      lines.push(`  ${row.raw.padEnd(12)} ${row.seconds === null ? '无法识别' : formatHMS(row.seconds)}`)
    }
    lines.push('')
    if (mode === 'sum') {
      lines.push(`合计 ${parsed.length} 项：${formatHMS(total)}`)
      lines.push(`小数：${(total / 3600).toFixed(2)} 小时 / ${Math.round(total / 60)} 分钟`)
      if (unit === 'minutes') lines.push(`分钟数：${(total / 60).toFixed(2)}`)
    } else {
      const first = parsed[0]?.seconds ?? 0
      const rest = parsed.slice(1).reduce((sum, row) => sum + (row.seconds ?? 0), 0)
      const remain = first - rest
      lines.push(`第一项 ${formatHMS(first)} 减去其余 ${parsed.length - 1} 项（${formatHMS(rest)}）`)
      lines.push(`剩余：${remain >= 0 ? '' : '−'}${formatHMS(Math.abs(remain))}`)
    }
    if (invalid.length > 0) {
      lines.push('')
      lines.push(`有 ${invalid.length} 行无法识别：${invalid.map(row => row.raw).join('、')}`)
    }
    return lines.join('\n')
  }, [parsed, total, mode, unit, invalid])

  return (
    <ToolLayout
      title="多段时长求和"
      description="把多段计时相加：支持 1h20m、45m、2:30、01:05:00 以及纯数字（默认按分钟）混合输入，输出时分秒与小数小时。"
    >
      <Panel title="时长列表">
        <TextBox value={text} onChange={setText} rows={8} />
        <div className="faint" style={{ marginTop: 8 }}>
          已识别 {parsed.length - invalid.length} 行{invalid.length > 0 ? `，${invalid.length} 行无法解析` : ''}
        </div>
      </Panel>

      <Panel title="模式">
        <div className="grid2">
          <Field label="计算方式">
            <Segmented
              value={mode}
              onChange={value => setMode(value as 'sum' | 'diff')}
              options={[
                { value: 'sum', label: '全部相加' },
                { value: 'diff', label: '首项减其余' },
              ]}
            />
          </Field>
          <Field label="额外单位">
            <Segmented
              value={unit}
              onChange={value => setUnit(value as 'minutes' | 'hours')}
              options={[
                { value: 'minutes', label: '显示分钟' },
                { value: 'hours', label: '只显示小时' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">合计 {formatHMS(total)}</span>
          <span className="chip mono">{(total / 3600).toFixed(2)} 小时</span>
          <span className="chip mono">{Math.round(total / 60)} 分钟</span>
        </div>
      </Panel>

      <Panel
        title="明细"
        action={
          <Button
            onClick={() => {
              void copyText(text2)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={text2} rows={14} />
      </Panel>

      <Panel title="支持的写法">
        <table className="data-table">
          <thead>
            <tr>
              <th>写法</th>
              <th>含义</th>
            </tr>
          </thead>
          <tbody>
            <tr><td className="mono">1h20m</td><td>1 小时 20 分</td></tr>
            <tr><td className="mono">45m</td><td>45 分钟</td></tr>
            <tr><td className="mono">2:30</td><td>2 分 30 秒（冒号较短视为分:秒）</td></tr>
            <tr><td className="mono">1:05:00</td><td>1 小时 5 分</td></tr>
            <tr><td className="mono">90</td><td>纯数字按分钟，等于 1:30:00</td></tr>
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}

