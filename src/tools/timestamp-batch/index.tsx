import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const pad = (value: number): string => String(value).padStart(2, '0')

const formatLocal = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`

/** 判断输入是时间戳还是日期字符串，返回 Date；失败返回 null */
const toDate = (token: string): { date: Date; kind: 's' | 'ms' | 'date' } | null => {
  const text = token.trim()
  if (!text) return null
  if (/^-?\d+(\.\d+)?$/.test(text)) {
    const value = Number(text)
    const isMs = Math.abs(value) >= 1e11
    const date = new Date(isMs ? value : value * 1000)
    if (Number.isNaN(date.getTime())) return null
    return { date, kind: isMs ? 'ms' : 's' }
  }
  const normalized = text.replace(/[/]/g, '-').replace('T', ' ')
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ ](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/.exec(normalized)
  if (!match) return null
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] ?? 0),
    Number(match[5] ?? 0),
    Number(match[6] ?? 0),
  )
  return Number.isNaN(date.getTime()) ? null : { date, kind: 'date' }
}

export default function TimestampBatchTool() {
  const [raw, setRaw] = useState('1766188800\n1766188800000\n2026-12-20 08:00:00\n2026/12/31')
  const [target, setTarget] = useState<'both' | 'date' | 'ts'>('both')
  const toast = useToast()

  const lines = useMemo(() => {
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => {
        const parsed = toDate(line)
        if (!parsed) return { input: line, output: '无法识别' }
        const seconds = Math.floor(parsed.date.getTime() / 1000)
        const millis = parsed.date.getTime()
        if (target === 'date') return { input: line, output: formatLocal(parsed.date) }
        if (target === 'ts') return { input: line, output: `${seconds} / ${millis}` }
        return {
          input: line,
          output: `${formatLocal(parsed.date)}　|　${seconds}s　|　${millis}ms${parsed.kind === 's' ? '　（按秒解析）' : parsed.kind === 'ms' ? '　（按毫秒解析）' : ''}`,
        }
      })
  }, [raw, target])

  const text = lines.map((line) => line.output).join('\n')

  return (
    <ToolLayout title="时间戳批量转换" description="一行一个，时间戳与日期可以混着贴，自动判断秒还是毫秒，按本地时区输出">
      <Panel
        title="输入"
        action={
          <Segmented
            value={target}
            onChange={setTarget}
            options={[
              { value: 'both', label: '全都要' },
              { value: 'date', label: '只要日期' },
              { value: 'ts', label: '只要时间戳' },
            ]}
          />
        }
      >
        <TextBox value={raw} onChange={setRaw} rows={7} placeholder={'1766188800\n2026-12-20 08:00:00'} />
        <div className="row" style={{ marginTop: 12, gap: 10 }}>
          <Button variant="ghost" onClick={() => copyText(text).then((ok) => toast(ok ? '结果已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制结果
          </Button>
          <span className="faint" style={{ fontSize: 12.5, alignSelf: 'center' }}>
            绝对值 ≥ 1e11 视为毫秒；日期按浏览器本地时区（{Intl.DateTimeFormat().resolvedOptions().timeZone}）解读
          </span>
        </div>
      </Panel>

      <Panel title={`结果（${lines.length} 行）`}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 220 }}>输入</th>
              <th>输出</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={`${line.input}-${index}`}>
                <td className="mono">{line.input}</td>
                <td className="mono" style={{ color: line.output === '无法识别' ? 'var(--danger)' : undefined }}>
                  {line.output}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ToolLayout>
  )
}
