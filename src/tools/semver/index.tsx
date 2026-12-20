import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

interface Version {
  major: number
  minor: number
  patch: number
  pre: string[]
  build: string
}

const parse = (raw: string): Version => {
  const text = raw.trim().replace(/^v/i, '')
  const match = text.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/)
  if (!match) throw new Error(`「${text}」不是合法的版本号`)
  return {
    major: Number(match[1]),
    minor: Number(match[2] ?? 0),
    patch: Number(match[3] ?? 0),
    pre: match[4] ? match[4].split('.') : [],
    build: match[5] ?? '',
  }
}

const comparePre = (left: string[], right: string[]): number => {
  if (!left.length && !right.length) return 0
  if (!left.length) return 1
  if (!right.length) return -1
  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    const a = left[index]
    const b = right[index]
    if (a === undefined) return -1
    if (b === undefined) return 1
    const aNum = /^\d+$/.test(a)
    const bNum = /^\d+$/.test(b)
    if (aNum && bNum) {
      const diff = Number(a) - Number(b)
      if (diff !== 0) return diff > 0 ? 1 : -1
    } else if (aNum !== bNum) {
      return aNum ? -1 : 1
    } else if (a !== b) {
      return a > b ? 1 : -1
    }
  }
  return 0
}

const compare = (left: Version, right: Version): number => {
  if (left.major !== right.major) return left.major > right.major ? 1 : -1
  if (left.minor !== right.minor) return left.minor > right.minor ? 1 : -1
  if (left.patch !== right.patch) return left.patch > right.patch ? 1 : -1
  return comparePre(left.pre, right.pre)
}

const satisfies = (version: Version, range: string): { ok: boolean; note: string } => {
  const text = range.trim()
  const target = (value: string) => parse(value)
  const upperFrom = (base: Version, kind: '^' | '~'): Version => {
    if (kind === '~') return { major: base.major, minor: base.minor + 1, patch: 0, pre: [], build: '' }
    if (base.major > 0) return { major: base.major + 1, minor: 0, patch: 0, pre: [], build: '' }
    if (base.minor > 0) return { major: 0, minor: base.minor + 1, patch: 0, pre: [], build: '' }
    return { major: 0, minor: 0, patch: base.patch + 1, pre: [], build: '' }
  }
  const ops: [RegExp, (value: string) => { ok: boolean; note: string }][] = [
    [/^\^/, (value) => {
      const base = target(value.slice(1))
      const withRange = compare(version, base) >= 0 && compare(version, upperFrom(base, '^')) < 0
      return { ok: withRange, note: `^${value.slice(1)} 允许 < ${upperFrom(base, '^').major}.${upperFrom(base, '^').minor}.${upperFrom(base, '^').patch}` }
    }],
    [/^~/, (value) => {
      const base = target(value.slice(1))
      const upper = upperFrom(base, '~')
      return { ok: compare(version, base) >= 0 && compare(version, upper) < 0, note: `~${value.slice(1)} 允许 < ${upper.major}.${upper.minor}.${upper.patch}` }
    }],
    [/^>=/, (value) => ({ ok: compare(version, target(value.slice(2))) >= 0, note: '大于等于' })],
    [/^<=/, (value) => ({ ok: compare(version, target(value.slice(2))) <= 0, note: '小于等于' })],
    [/^>/, (value) => ({ ok: compare(version, target(value.slice(1))) > 0, note: '大于' })],
    [/^</, (value) => ({ ok: compare(version, target(value.slice(1))) < 0, note: '小于' })],
    [/^=/, (value) => ({ ok: compare(version, target(value.slice(1))) === 0, note: '等于' })],
  ]
  if (text === '*' || text === '' || text === 'x') return { ok: true, note: '任意版本' }
  for (const [pattern, handler] of ops) if (pattern.test(text)) return handler(text)
  return { ok: compare(version, target(text)) === 0, note: '精确匹配' }
}

interface SemverOut {
  error: string
  sign: string
  label: string
  detail: string
  pre: string
  satisfy: { ok: boolean; note: string }
}

export default function SemverTool() {
  const [left, setLeft] = useState('1.4.2')
  const [right, setRight] = useState('1.10.0')
  const [range, setRange] = useState('^1.4.0')

  const out: SemverOut = useMemo(() => {
    const empty: SemverOut = { error: '', sign: '=', label: '', detail: '', pre: '', satisfy: { ok: false, note: '' } }
    try {
      const a = parse(left)
      const b = parse(right)
      const diff = compare(a, b)
      const check = satisfies(a, range)
      return {
        ...empty,
        error: '',
        sign: diff > 0 ? '>' : diff < 0 ? '<' : '=',
        label: diff > 0 ? '左边更新' : diff < 0 ? '右边更新' : '完全相同',
        detail: `major ${a.major} vs ${b.major}，minor ${a.minor} vs ${b.minor}，patch ${a.patch} vs ${b.patch}`,
        pre: a.pre.length ? `左边是预发布版 -${a.pre.join('.')}（同号情况下预发布版小于正式版）` : '左边是正式版',
        satisfy: check,
      }
    } catch (err) {
      return { ...empty, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [left, right, range])

  return (
    <ToolLayout title="语义化版本比较" description="1.10 比 1.9 大这种坑，交给字符串比较就会错；这里按 SemVer 2.0 逐段比">
      <Panel title="两个版本">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Field label="版本 A" inline>
            <Input value={left} onChange={setLeft} placeholder="1.4.2" ariaLabel="版本 A" />
          </Field>
          <Field label="版本 B" inline>
            <Input value={right} onChange={setRight} placeholder="1.10.0" ariaLabel="版本 B" />
          </Field>
          <Field label="依赖范围" inline hint="^ ~ >= <= > < = *">
            <Input value={range} onChange={setRange} placeholder="^1.4.0" ariaLabel="依赖范围" />
          </Field>
        </div>
      </Panel>

      {out.error ? (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <Panel title="结果">
          <table className="data-table">
            <tbody>
              <tr>
                <td style={{ width: 170 }}>比较结果</td>
                <td className="mono" style={{ fontSize: 18 }}>
                  {left} {out.sign} {right}
                  <span className="faint" style={{ fontSize: 13, marginLeft: 10 }}>{out.label}</span>
                </td>
              </tr>
              <tr>
                <td>逐段对比</td>
                <td className="mono">{out.detail}</td>
              </tr>
              <tr>
                <td>预发布标识</td>
                <td>{out.pre}</td>
              </tr>
              <tr>
                <td>是否满足范围</td>
                <td style={{ color: out.satisfy.ok ? 'var(--success)' : 'var(--danger)' }}>
                  {out.satisfy.ok ? '满足' : '不满足'}　<span className="faint">{out.satisfy.note}</span>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
            SemVer 的规则：数字段按数值比较（1.10 &gt; 1.9）；有预发布标识的版本小于同号正式版（1.0.0-rc.1 &lt; 1.0.0）；构建元数据（+ 后的部分）不参与比较。
            <code className="mono">^</code> 允许不改变最左侧非零位，<code className="mono">~</code> 只允许 patch 级变化。
          </p>
        </Panel>
      )}
    </ToolLayout>
  )
}
