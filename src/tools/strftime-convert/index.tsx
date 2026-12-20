import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Family = 'strftime' | 'java' | 'moment' | 'go' | 'csharp' | 'php'

interface Token {
  token: string
  strftime: string
  java: string
  moment: string
  go: string
  csharp: string
  php: string
  sample: string
  note: string
}

const TABLE: Token[] = [
  { token: '年（4 位）', strftime: '%Y', java: 'yyyy', moment: 'YYYY', go: '2006', csharp: 'yyyy', php: 'Y', sample: '2026', note: '最常用' },
  { token: '年（2 位）', strftime: '%y', java: 'yy', moment: 'YY', go: '06', csharp: 'yy', php: 'y', sample: '26', note: '' },
  { token: '月（补零）', strftime: '%m', java: 'MM', moment: 'MM', go: '01', csharp: 'MM', php: 'm', sample: '12', note: '' },
  { token: '月（不补零）', strftime: '%-m', java: 'M', moment: 'M', go: '1', csharp: 'M', php: 'n', sample: '12', note: '' },
  { token: '日（补零）', strftime: '%d', java: 'dd', moment: 'DD', go: '02', csharp: 'dd', php: 'd', sample: '20', note: '' },
  { token: '日（不补零）', strftime: '%-d', java: 'd', moment: 'D', go: '2', csharp: 'd', php: 'j', sample: '20', note: '' },
  { token: '时（24 小时）', strftime: '%H', java: 'HH', moment: 'HH', go: '15', csharp: 'HH', php: 'H', sample: '23', note: 'Go 的时间基准是 15:04:05' },
  { token: '时（12 小时）', strftime: '%I', java: 'hh', moment: 'hh', go: '03', csharp: 'hh', php: 'h', sample: '11', note: '' },
  { token: '分', strftime: '%M', java: 'mm', moment: 'mm', go: '04', csharp: 'mm', php: 'i', sample: '45', note: 'PHP 的 i 是分钟，不是 m' },
  { token: '秒', strftime: '%S', java: 'ss', moment: 'ss', go: '05', csharp: 'ss', php: 's', sample: '09', note: '' },
  { token: '毫秒', strftime: '%L', java: 'SSS', moment: 'SSS', go: '000', csharp: 'fff', php: 'v', sample: '123', note: '' },
  { token: '星期（全称）', strftime: '%A', java: 'EEEE', moment: 'dddd', go: 'Monday', csharp: 'dddd', php: 'l', sample: 'Sunday', note: '' },
  { token: '星期（缩写）', strftime: '%a', java: 'EEE', moment: 'ddd', go: 'Mon', csharp: 'ddd', php: 'D', sample: 'Sun', note: '' },
  { token: '月份全称', strftime: '%B', java: 'MMMM', moment: 'MMMM', go: 'January', csharp: 'MMMM', php: 'F', sample: 'December', note: '' },
  { token: '月份缩写', strftime: '%b', java: 'MMM', moment: 'MMM', go: 'Jan', csharp: 'MMM', php: 'M', sample: 'Dec', note: '' },
  { token: '上午 / 下午', strftime: '%p', java: 'a', moment: 'A', go: 'PM', csharp: 'tt', php: 'A', sample: 'PM', note: '' },
  { token: '时区偏移', strftime: '%z', java: 'Z', moment: 'ZZ', go: '-0700', csharp: 'zzz', php: 'O', sample: '+0800', note: '' },
  { token: 'Unix 秒', strftime: '%s', java: '（无）', moment: 'X', go: '（无）', csharp: '（无）', php: 'U', sample: '1766200000', note: 'Java / Go 需走时间对象' },
  { token: 'ISO 周', strftime: '%V', java: 'ww', moment: 'WW', go: '（无）', csharp: '（无）', php: 'W', sample: '51', note: '' },
  { token: '年中第几天', strftime: '%j', java: 'DDD', moment: 'DDD', go: '002', csharp: '（无）', php: 'z', sample: '354', note: 'PHP 的 z 从 0 开始' },
]

const labelOf: Record<Family, string> = {
  strftime: 'C strftime',
  java: 'Java / SimpleDateFormat',
  moment: 'Moment / Day.js',
  go: 'Go time.Format',
  csharp: 'C# DateTime',
  php: 'PHP date()',
}

export default function StrftimeConvertTool() {
  const [from, setFrom] = useState<Family>('strftime')
  const [to, setTo] = useState<Family>('java')
  const [pattern, setPattern] = useState('%Y-%m-%d %H:%M:%S')
  const toast = useToast()

  const result = useMemo(() => {
    const tokens = TABLE.map(t => t[from]).filter(v => v && !v.startsWith('（'))
    // 按长度降序占位替换，避免 %Y 被 %YY 之类误伤
    const ordered = [...tokens].sort((a, b) => b.length - a.length)
    let work = pattern
    const used: Token[] = []
    ordered.forEach((tok, i) => {
      if (!work.includes(tok)) return
      const row = TABLE.find(t => t[from] === tok)
      if (!row) return
      used.push(row)
      work = work.split(tok).join(`\u0000${i}\u0000`)
    })
    // 还原未匹配的占位符
    work = work.replace(/\u0000(\d+)\u0000/g, (_m, idx) => {
      const tok = ordered[Number(idx)]
      const row = TABLE.find(t => t[from] === tok)
      return row ? row[to] : tok
    })
    const unmatched = ordered.filter(tok => !used.some(u => u[from] === tok))
    const sampleOut = used.reduce((acc, row) => acc.split(row[to]).join(row.sample), work)
    return { out: work, used, unmatched, sampleOut }
  }, [from, to, pattern])

  return (
    <ToolLayout title="strftime 格式转换" description="strftime、SimpleDateFormat、Moment、Go、C# 与 PHP 日期格式串互转，附样例输出。">
      <Panel title="转换方向">
        <div className="grid2">
          <Field label="源格式">
            <select
              value={from}
              onChange={e => setFrom(e.target.value as Family)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
              aria-label="源格式"
            >
              {(Object.keys(labelOf) as Family[]).map(k => (
                <option key={k} value={k}>{labelOf[k]}</option>
              ))}
            </select>
          </Field>
          <Field label="目标格式">
            <select
              value={to}
              onChange={e => setTo(e.target.value as Family)}
              style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
              aria-label="目标格式"
            >
              {(Object.keys(labelOf) as Family[]).map(k => (
                <option key={k} value={k}>{labelOf[k]}</option>
              ))}
            </select>
          </Field>
        </div>
      </Panel>

      <Panel title="格式串">
        <Field label={`${labelOf[from]} 格式`} hint="分隔符、文本、引号会原样保留">
          <TextBox value={pattern} onChange={setPattern} rows={3} mono />
        </Field>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{result.out || '（空）'}</span>
          <span className="chip mono">样例 {result.sampleOut || '—'}</span>
        </div>
        <div className="faint" style={{ marginTop: 8 }}>
          识别到 {result.used.length} 个占位符：{result.used.map(u => `${u[from]} → ${u[to]}`).join('，') || '无'}
        </div>
      </Panel>

      <Panel title="全部对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>含义</th>
              <th>strftime</th>
              <th>Java</th>
              <th>Moment</th>
              <th>Go</th>
              <th>C#</th>
              <th>PHP</th>
              <th>样例</th>
            </tr>
          </thead>
          <tbody>
            {TABLE.map(t => (
              <tr key={t.token}>
                <td>{t.token}</td>
                <td className="mono">{t.strftime}</td>
                <td className="mono">{t.java}</td>
                <td className="mono">{t.moment}</td>
                <td className="mono">{t.go}</td>
                <td className="mono">{t.csharp}</td>
                <td className="mono">{t.php}</td>
                <td className="mono faint">{t.sample}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="复制结果"
        action={
          <Button
            onClick={() => {
              void copyText(result.out)
              toast('已复制', 'success')
            }}
          >
            复制目标格式
          </Button>
        }
      >
        <ResultBox value={result.out} rows={4} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Go 的日期格式不是占位符而是「基准时间」2006-01-02 15:04:05，工具按此规则替换。</li>
          <li>PHP date() 里 m 是月、i 是分钟、s 是秒，与 strftime 习惯不同，最容易写错。</li>
          <li>Java 8+ 的 java.time 用 yyyy-MM-dd，SSS 才是毫秒；simple 的 Z 是 +0800 形式。</li>
          <li>未在对照表内的后缀（如 %Z 时区名）会原样保留，需手工确认。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
