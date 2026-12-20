import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const CHARSETS: { id: string; label: string; tokens: string; size: number; sample: string }[] = [
  { id: 'l', label: '小写字母 a-z', tokens: '?l', size: 26, sample: 'abcdefghijklmnopqrstuvwxyz' },
  { id: 'u', label: '大写字母 A-Z', tokens: '?u', size: 26, sample: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { id: 'd', label: '数字 0-9', tokens: '?d', size: 10, sample: '0123456789' },
  { id: 's', label: '常用符号', tokens: '?s', size: 33, sample: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~' },
  { id: 'a', label: '以上全部 ?a', tokens: '?a', size: 95, sample: 'all printable ascii' },
  { id: 'b', label: '全部字节 ?b', tokens: '?b', size: 256, sample: 'all bytes' },
]

interface Slot {
  charset: string
  fixed: string
  useFixed: boolean
}

const fmtBig = (v: number) => {
  if (!Number.isFinite(v)) return '溢出'
  if (v >= 1e15) return v.toExponential(3)
  return v.toLocaleString('en-US')
}

const humanTime = (count: number, perSecond: number) => {
  const seconds = count / perSecond
  if (!Number.isFinite(seconds)) return '—'
  const units: [number, string][] = [
    [31536000, '年'],
    [86400, '天'],
    [3600, '小时'],
    [60, '分钟'],
    [1, '秒'],
  ]
  if (seconds < 1) return '不到 1 秒'
  for (const [scale, name] of units) {
    if (seconds >= scale) {
      const v = seconds / scale
      return `${v.toExponential(2)} ${name}`
    }
  }
  return `${seconds.toFixed(2)} 秒`
}

export default function HashcatMaskTool() {
  const [slots, setSlots] = useState<Slot[]>([
    { charset: 'u', fixed: '', useFixed: false },
    { charset: 'l', fixed: '', useFixed: false },
    { charset: 'l', fixed: '', useFixed: false },
    { charset: 'l', fixed: '', useFixed: false },
    { charset: 'd', fixed: '', useFixed: false },
    { charset: 'd', fixed: '', useFixed: false },
    { charset: 's', fixed: '', useFixed: false },
    { charset: 'd', fixed: '', useFixed: true },
  ])
  const [speed, setSpeed] = useState('10000000')
  const toast = useToast()

  const mask = useMemo(
    () =>
      slots
        .map(s => {
          if (s.useFixed && s.fixed) return s.fixed
          const cs = CHARSETS.find(c => c.id === s.charset)
          return cs?.tokens ?? '?a'
        })
        .join(''),
    [slots]
  )

  const space = useMemo(() => {
    let total = 1
    for (const s of slots) {
      const size = s.useFixed && s.fixed ? 1 : CHARSETS.find(c => c.id === s.charset)?.size ?? 95
      total *= size
    }
    return total
  }, [slots])

  const perSec = Math.max(1, Number(speed) || 1)

  const examples = useMemo(() => {
    const build = (id: string) => {
      const cs = CHARSETS.find(c => c.id === id)!
      return cs.sample
    }
    const sampleOf = (s: Slot) => {
      if (s.useFixed && s.fixed) return s.fixed
      const cs = CHARSETS.find(c => c.id === s.charset)!
      return build(cs.id)[0] ?? 'a'
    }
    return slots.map(sampleOf).join('')
  }, [slots])

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`掩码：${mask}`)
    lines.push(`长度：${slots.length} 位`)
    lines.push(`搜索空间：${fmtBig(space)} 个候选`)
    lines.push(`按 ${fmtBig(perSec)} H/s 估算耗时：${humanTime(space, perSec)}`)
    lines.push('')
    lines.push('各位置：')
    slots.forEach((s, i) => {
      if (s.useFixed && s.fixed) lines.push(`  第 ${i + 1} 位\t固定字符「${s.fixed}」`)
      else {
        const cs = CHARSETS.find(c => c.id === s.charset)
        lines.push(`  第 ${i + 1} 位\t${cs?.label}\t${cs?.tokens}\t${cs?.size} 种`)
      }
    })
    lines.push('')
    lines.push('示例候选（按顺序取每个位置的首个字符）：')
    lines.push(`  ${examples}`)
    lines.push('')
    lines.push('hashcat 命令示例：')
    lines.push(`  hashcat -a 3 -m 1000 hash.txt '${mask}'`)
    lines.push('')
    lines.push('说明：?l 小写、?u 大写、?d 数字、?s 符号、?a 全部可打印、?b 全部字节；固定字符直接写在掩码里。')
    return lines.join('\n')
  }, [mask, slots, space, perSec, examples])

  const update = (i: number, patch: Partial<Slot>) =>
    setSlots(prev => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)))

  return (
    <ToolLayout title="hashcat 掩码生成" description="逐位选择字符集或固定字符，拼出 hashcat 掩码并估算搜索空间与耗时。">
      <Panel title="掩码预览">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="chip chip-ok mono">{mask || '（空）'}</span>
          <span className="chip mono">{slots.length} 位</span>
          <span className="chip mono">{fmtBig(space)} 个候选</span>
          <span className="chip mono">≈ {humanTime(space, perSec)}</span>
        </div>
      </Panel>

      <Panel
        title="逐位设置"
        action={
          <Button
            variant="ghost"
            onClick={() => setSlots(prev => (prev.length >= 32 ? prev : [...prev, { charset: 'd', fixed: '', useFixed: false }]))}
          >
            追加一位
          </Button>
        }
      >
        <div className="stack">
          {slots.map((s, i) => (
            <div key={i} className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="faint" style={{ width: 52 }}>第 {i + 1} 位</span>
              <select
                value={s.charset}
                onChange={e => update(i, { charset: e.target.value })}
                disabled={s.useFixed}
                style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text)' }}
                aria-label={`第 ${i + 1} 位字符集`}
              >
                {CHARSETS.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <Button variant={s.useFixed ? 'primary' : 'ghost'} onClick={() => update(i, { useFixed: !s.useFixed })}>
                {s.useFixed ? '固定字符' : '字符集'}
              </Button>
              {s.useFixed && (
                <Input
                  value={s.fixed}
                  onChange={v => update(i, { fixed: v.slice(0, 1) })}
                  placeholder="1 个字符"
                  ariaLabel={`第 ${i + 1} 位固定字符`}
                  style={{ width: 90 }}
                />
              )}
              <Button variant="ghost" onClick={() => setSlots(prev => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)))}>
                删除
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="性能假设">
        <Field label="每秒尝试次数（H/s）" hint="常见参考：CPU 约 1e6–1e8，GPU 约 1e10–1e11（视算法与显卡）">
          <Input value={speed} onChange={setSpeed} type="number" min={1} ariaLabel="每秒次数" />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          {[
            ['1e6', 1e6],
            ['1e8', 1e8],
            ['1e10', 1e10],
          ].map(([label, v]) => (
            <Button key={String(label)} variant="ghost" onClick={() => setSpeed(String(v))}>{label} H/s</Button>
          ))}
        </div>
      </Panel>

      <Panel
        title="结果"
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

      <Panel title="常用字符集">
        <table className="data-table">
          <thead><tr><th>记号</th><th>含义</th><th>字符数</th></tr></thead>
          <tbody>
            {CHARSETS.map(c => (
              <tr key={c.id}>
                <td className="mono">{c.tokens}</td>
                <td className="faint">{c.label}</td>
                <td className="mono">{c.size}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>本工具只生成掩码表达式与空间估算，不执行任何破解任务，请仅用于自有系统的口令强度评估。</li>
          <li>把固定字符（如已知的年份、公司缩写）写死在掩码里能大幅缩小空间，这也是评估弱口令的常用手法。</li>
          <li>搜索空间是各位字符数的乘积，多一位 ?a 就乘 95，增长速度极快。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
