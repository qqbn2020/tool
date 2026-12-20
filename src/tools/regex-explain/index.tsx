import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

interface Token {
  text: string
  kind: string
  note: string
}

const CLASS_NAMES: Record<string, string> = {
  d: '数字 0–9',
  D: '非数字',
  w: '单词字符（字母、数字、下划线）',
  W: '非单词字符',
  s: '空白字符（空格、制表、换行）',
  S: '非空白字符',
  b: '单词边界（位置）',
  B: '非单词边界',
  n: '换行 LF',
  r: '回车 CR',
  t: '制表符',
}

function tokenize(pattern: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  let groupIndex = 0
  while (i < pattern.length) {
    const char = pattern[i]
    if (char === '(') {
      let kind = '分组'
      let note = '捕获分组，可用 $' + (++groupIndex) + ' 引用'
      if (pattern.startsWith('(?:', i)) {
        kind = '非捕获分组'
        note = '只分组不捕获，减少编号占用'
      } else if (pattern.startsWith('(?=', i)) {
        kind = '先行断言'
        note = '后面必须匹配，但不消耗字符'
      } else if (pattern.startsWith('(?!', i)) {
        kind = '否定先行'
        note = '后面不能匹配，不消耗字符'
      } else if (pattern.startsWith('(?<=', i)) {
        kind = '后行断言'
        note = '前面必须匹配，不消耗字符'
      } else if (pattern.startsWith('(?<!', i)) {
        kind = '否定后行'
        note = '前面不能匹配，不消耗字符'
      } else if (pattern.startsWith('(?<', i)) {
        kind = '命名分组'
        note = '具名捕获组，可用 groups 读取'
      }
      const prefixLength = pattern.startsWith('(?<=', i) || pattern.startsWith('(?<!', i) ? 4 : pattern.startsWith('(?', i) ? 3 : 1
      tokens.push({ text: pattern.slice(i, i + prefixLength), kind, note })
      i += prefixLength
      continue
    }
    if (char === ')') {
      tokens.push({ text: ')', kind: '分组结束', note: '后续量词作用于整个分组' })
      i++
      continue
    }
    if (char === '[') {
      const end = pattern.indexOf(']', i + 1)
      const segment = end === -1 ? pattern.slice(i) : pattern.slice(i, end + 1)
      tokens.push({
        text: segment,
        kind: '字符集',
        note: segment.includes('^') ? '取反字符集：不在其中任一字符' : '命中集合内任意一个字符',
      })
      i += segment.length
      continue
    }
    if (char === '\\') {
      const next = pattern[i + 1] ?? ''
      const label = CLASS_NAMES[next]
      tokens.push({
        text: '\\' + next,
        kind: label ? '预定义类' : '转义',
        note: label ? `匹配${label}` : `匹配字面字符 ${next}`,
      })
      i += 2
      continue
    }
    if ('*+?'.includes(char)) {
      const lazy = pattern[i + 1] === '?'
      const note = lazy ? '懒惰量词：尽可能少匹配' : '贪婪量词：尽可能多匹配'
      tokens.push({ text: char + (lazy ? '?' : ''), kind: '量词', note })
      i += lazy ? 2 : 1
      continue
    }
    if (char === '{') {
      const end = pattern.indexOf('}', i)
      const segment = end === -1 ? pattern.slice(i) : pattern.slice(i, end + 1)
      tokens.push({ text: segment, kind: '量词', note: '出现次数范围' })
      i += segment.length
      continue
    }
    if (char === '^') {
      tokens.push({ text: '^', kind: '锚点', note: '行首（多行模式下每行开头）' })
      i++
      continue
    }
    if (char === '$') {
      tokens.push({ text: '$', kind: '锚点', note: '行尾（多行模式下每行结尾）' })
      i++
      continue
    }
    if (char === '.') {
      tokens.push({ text: '.', kind: '通配', note: '任意字符（默认不含换行）' })
      i++
      continue
    }
    if (char === '|') {
      tokens.push({ text: '|', kind: '分支', note: '左右任选其一' })
      i++
      continue
    }
    tokens.push({ text: char, kind: '字面量', note: `匹配字符 ${char}` })
    i++
  }
  return tokens
}

function warningsOf(pattern: string, flags: string) {
  const list: string[] = []
  if (/\([^)]*[+*]\)[+*]/.test(pattern)) list.push('形如 (a+)+ 的嵌套量词极易回溯爆炸，遇到超长输入会卡死，建议改写为原子分组或减少嵌套。')
  if (/\(\.\*\){1}/.test(pattern) || /\.\*\.\*/.test(pattern)) list.push('多个 .* 连用会显著放大回溯，尽量用更具体的字符集约束。')
  if (/^\.\*/.test(pattern)) list.push('以 .* 开头的正则在长文本里每次都要从头试，能用锚点或字符集就换掉。')
  if (!flags.includes('i') && /[A-Za-z]/.test(pattern.replace(/\\./g, ''))) list.push('包含字母但没有 i 标记，大小写将严格区分。')
  if (flags.includes('g')) list.push('带 g 标记的 test/exec 会保留 lastIndex，连续调用结果可能不一致，注意手动重置。')
  if (pattern.includes('\\d') && !pattern.includes('\\d{')) list.push('单个 \\d 只匹配一个数字，匹配多位数字需写成 \\d+ 或 \\d{n,m}。')
  if (!/[\^$]/.test(pattern) && !flags.includes('m')) list.push('没有锚点意味着只要有子串匹配就成立，整串校验请加 ^ 与 $。')
  return list
}

export default function RegexExplainTool() {
  const [pattern, setPattern] = useState('^(\\d{4})-(\\d{2})-(\\d{2})$')
  const [flags, setFlags] = useState('gm')

  const tokens = useMemo(() => tokenize(pattern), [pattern])
  const warnings = useMemo(() => warningsOf(pattern, flags), [pattern, flags])

  const test = useMemo(() => {
    try {
      const regex = new RegExp(pattern, flags)
      const sample = '2026-12-20'
      const match = regex.exec(sample)
      return match
        ? { ok: true as const, text: `用示例 2026-12-20 测试：匹配成功，结果 ${JSON.stringify(match[0])}，捕获 ${match.slice(1).length} 组` }
        : { ok: false as const, text: '用示例 2026-12-20 测试：没有匹配到，可能规则限制较严格' }
    } catch (error) {
      return { ok: false as const, text: '正则语法错误：' + (error instanceof Error ? error.message : String(error)) }
    }
  }, [pattern, flags])

  return (
    <ToolLayout
      title="正则拆解解释"
      description="逐 token 拆开正则，说清每个符号的作用，并把回溯爆炸这类隐患提前点出来"
    >
      <Panel title="正则">
        <Field label="表达式" hint="不带首尾斜杠，例如 ^\d{4}-\d{2}$">
          <Input value={pattern} onChange={setPattern} placeholder="^(\d{4})-(\d{2})$" />
        </Field>
        <Field label="标记" hint="g i m s u y 任意组合">
          <Input value={flags} onChange={setFlags} placeholder="gm" />
        </Field>
        <div className="faint" style={{ fontSize: 13 }}>{test.text}</div>
      </Panel>

      <Panel title="逐段解释" action={<span className="chip">{tokens.length} 个 token</span>}>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>片段</th>
              <th>类型</th>
              <th>含义</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map((token, index) => (
              <tr key={index}>
                <td className="faint">{index + 1}</td>
                <td className="mono">{token.text}</td>
                <td>{token.kind}</td>
                <td className="faint">{token.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="潜在问题">
        {warnings.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>没有发现典型风险项</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
            {warnings.map(item => (
              <li key={item} style={{ color: 'var(--warning)' }}>
                {item}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="常用片段">
        <table className="data-table">
          <thead>
            <tr>
              <th>片段</th>
              <th>含义</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['\\d{4}-\\d{2}-\\d{2}', '日期 YYYY-MM-DD'],
              ['^[\\w.-]+@[\\w-]+\\.[\\w.]+$', '宽松的邮箱格式'],
              ['1[3-9]\\d{9}', '中国大陆手机号'],
              ['<([a-z][a-z0-9]*)\\b[^>]*>.*?<\\/\\1>', '最简单的标签配对（贪婪设为懒惰）'],
              ['(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}', '至少含大小写与数字，长度 ≥ 8'],
              ['\\b(?!admin\\b)\\w+', '排除特定词的单词匹配'],
            ].map(row => (
              <tr key={row[0]}>
                <td className="mono" style={{ fontSize: 12 }}>{row[0]}</td>
                <td className="faint">{row[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>本工具只做静态拆解，不做实际匹配；验证匹配结果请用「正则测试」。</li>
          <li>字符集里 `.`、`*`、`(` 等符号不需要转义，`^` 放在首位表示取反。</li>
          <li>命名分组 `(?&lt;name&gt;...)` 在旧浏览器与部分语言里语法不同（Python 是 `(?P&lt;name&gt;...)`）。</li>
          <li>回溯爆炸是最常见的正则事故来源：宁可写多个简单规则，也不要把复杂逻辑塞进一个嵌套量词。</li>
          <li>处理用户输入的正则要限长度、加超时，或用 RE2 这类线性引擎。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
