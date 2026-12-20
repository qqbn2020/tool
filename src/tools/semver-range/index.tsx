import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const parseVersion = (v: string) => {
  const m = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([\w.]+))?/.exec(v.trim())
  if (!m) return null
  return { major: Number(m[1]), minor: Number(m[2] ?? 0), patch: Number(m[3] ?? 0), pre: m[4] ?? null }
}

const cmp = (a: { major: number; minor: number; patch: number }, b: { major: number; minor: number; patch: number }) =>
  a.major !== b.major ? a.major - b.major : a.minor !== b.minor ? a.minor - b.minor : a.patch - b.patch

export default function SemverRangeTool() {
  const [range, setRange] = useState('^1.2.3')
  const [test, setTest] = useState('1.9.0')
  const toast = useToast()

  const info = useMemo(() => {
    const r = range.trim()
    const base = parseVersion(r.replace(/^[\^~>=<]+\s*/, '').split(/\s+/)[0] ?? '')
    if (!base) return { ok: false as const, error: '无法解析版本号，请检查格式（例如 ^1.2.3）' }
    const op = /^(\^|~|>=|<=|>|<|=)?/.exec(r)?.[1] ?? ''
    let min: { major: number; minor: number; patch: number } = { major: base.major, minor: base.minor, patch: base.patch }
    let max: { major: number; minor: number; patch: number } | null = null
    let maxExclusive = true
    let desc = ''
    if (op === '^') {
      if (base.major > 0) max = { major: base.major + 1, minor: 0, patch: 0 }
      else if (base.minor > 0) max = { major: 0, minor: base.minor + 1, patch: 0 }
      else max = { major: 0, minor: 0, patch: base.patch + 1 }
      desc = '兼容主版本：允许更新次版本与修订号，不允许改主版本'
    } else if (op === '~') {
      max = { major: base.major, minor: base.minor + 1, patch: 0 }
      desc = '兼容次版本：只允许更新修订号'
    } else if (op === '>=') {
      desc = '大于等于该版本，没有上界'
    } else if (op === '>') {
      min = { major: base.major, minor: base.minor, patch: base.patch + 1 }
      desc = '大于该版本'
    } else if (op === '<=') {
      max = { ...base }
      maxExclusive = false
      min = { major: 0, minor: 0, patch: 0 }
      desc = '小于等于该版本'
    } else if (op === '<') {
      max = { ...base }
      min = { major: 0, minor: 0, patch: 0 }
      desc = '小于该版本'
    } else if (/x|\*/.test(r)) {
      const parts = r.split('.')
      const majorFixed = parts[0] !== 'x' && parts[0] !== '*'
      const minorFixed = parts[1] && parts[1] !== 'x' && parts[1] !== '*'
      min = { major: majorFixed ? Number(parts[0]) : 0, minor: minorFixed ? Number(parts[1]) : 0, patch: 0 }
      max = majorFixed
        ? minorFixed
          ? { major: Number(parts[0]), minor: Number(parts[1]) + 1, patch: 0 }
          : { major: Number(parts[0]) + 1, minor: 0, patch: 0 }
        : null
      desc = '通配符：任意未指定的段都可以变化'
    } else {
      desc = '精确版本，只匹配这一个版本'
      max = { ...base }
      maxExclusive = false
    }
    const tv = parseVersion(test)
    let satisfied: boolean | null
    if (tv) {
      const ge = cmp(tv, min) >= 0
      const le = max ? (maxExclusive ? cmp(tv, max) < 0 : cmp(tv, max) <= 0) : true
      satisfied = ge && le
    } else {
      satisfied = null
    }
    return { ok: true as const, op, base, min, max, maxExclusive, desc, satisfied, tv }
  }, [range, test])

  const text = useMemo(() => {
    if (!info.ok) return info.error
    const lines: string[] = []
    lines.push(`区间：${range}`)
    lines.push(`含义：${info.desc}`)
    lines.push(`最低可接受：${info.min.major}.${info.min.minor}.${info.min.patch}`)
    if (info.max) {
      lines.push(
        `上界：${info.max.major}.${info.max.minor}.${info.max.patch} ${info.maxExclusive ? '（不含）' : '（含）'}`
      )
    } else {
      lines.push('上界：无')
    }
    if (info.satisfied !== null) {
      lines.push(`校验 ${test}：${info.satisfied ? '命中区间 ✓' : '不在区间内 ✗'}`)
    } else {
      lines.push(`校验 ${test}：版本号格式不正确`)
    }
    lines.push('')
    lines.push('等价写法：')
    if (info.op === '^' && info.max) {
      lines.push(`  >=${info.min.major}.${info.min.minor}.${info.min.patch} <${info.max.major}.${info.max.minor}.${info.max.patch}`)
    } else if (info.op === '~' && info.max) {
      lines.push(`  >=${info.min.major}.${info.min.minor}.${info.min.patch} <${info.max.major}.${info.max.minor}.${info.max.patch}`)
    } else if (info.max) {
      lines.push(`  >=${info.min.major}.${info.min.minor}.${info.min.patch} ${info.maxExclusive ? '<' : '<='}${info.max.major}.${info.max.minor}.${info.max.patch}`)
    } else {
      lines.push(`  >=${info.min.major}.${info.min.minor}.${info.min.patch}`)
    }
    return lines.join('\n')
  }, [info, range, test])

  return (
    <ToolLayout title="semver 区间解析" description="把 ^、~、>=、通配符等版本区间翻译成上下界，并校验指定版本是否命中。">
      <Panel title="版本区间">
        <div className="grid2">
          <Field label="区间表达式" hint="例如 ^1.2.3、~1.2、>=1.0.0、1.x、1.2.3">
            <Input value={range} onChange={setRange} ariaLabel="版本区间" />
          </Field>
          <Field label="待校验版本">
            <Input value={test} onChange={setTest} ariaLabel="版本号" />
          </Field>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          {['^1.2.3', '~1.2.3', '>=2.0.0', '1.x', '1.2.3', '<2.0.0', '^0.2.1'].map(r => (
            <Button key={r} variant="ghost" onClick={() => setRange(r)}>{r}</Button>
          ))}
        </div>
        {!info.ok && <div style={{ marginTop: 8, color: 'var(--danger)' }}>{info.error}</div>}
      </Panel>

      {info.ok && (
        <Panel title="结果">
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <span className="chip chip-ok mono">≥ {info.min.major}.{info.min.minor}.{info.min.patch}</span>
            <span className="chip mono">
              {info.max ? `${info.maxExclusive ? '<' : '≤'} ${info.max.major}.${info.max.minor}.${info.max.patch}` : '无上界'}
            </span>
            {info.satisfied !== null && (
              <span className={info.satisfied ? 'chip chip-ok' : 'chip'}>{info.satisfied ? '命中 ✓' : '不命中 ✗'}</span>
            )}
          </div>
          <div className="faint" style={{ marginTop: 8 }}>{info.desc}</div>
        </Panel>
      )}

      <Panel
        title="解析结果"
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
        <ResultBox value={text} rows={12} />
      </Panel>

      <Panel title="常用写法">
        <table className="data-table">
          <thead><tr><th>写法</th><th>允许范围</th><th>说明</th></tr></thead>
          <tbody>
            {[
              ['^1.2.3', '≥1.2.3 <2.0.0', '只锁主版本'],
              ['~1.2.3', '≥1.2.3 <1.3.0', '只锁次版本'],
              ['1.x', '≥1.0.0 <2.0.0', '主版本固定'],
              ['1.2.x', '≥1.2.0 <1.3.0', '主次固定'],
              ['>=1.0.0 <2.0.0', '组合区间', '最直观，推荐 CI 使用'],
              ['*', '任意版本', '等价于 latest'],
            ].map(([a, b, c]) => (
              <tr key={a}>
                <td className="mono">{a}</td>
                <td className="mono">{b}</td>
                <td className="faint">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>^ 在 0.x 版本下行为特殊：^0.2.1 只允许小于 0.3.0，因为 0.x 视为不稳定。</li>
          <li>预发布版本（1.2.3-beta.1）默认不满足普通区间，需要显式写进范围。</li>
          <li>这是简化解析，不处理 || 并集与空格分隔的多条件组合，复杂区间请手工核对。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
