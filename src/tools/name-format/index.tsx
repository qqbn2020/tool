import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Order = 'family-first' | 'given-first'

const titleCase = (s: string) =>
  s
    .split(/\s+/)
    .map(w => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ')

const CJK = /[\u4e00-\u9fa5]/

export default function NameFormatTool() {
  const [input, setInput] = useState('zhang wei\nli na\nsmith john\n欧阳修')
  const [order, setOrder] = useState<Order>('given-first')
  const [upper, setUpper] = useState(false)
  const toast = useToast()

  const rows = useMemo(() => {
    return input
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)
      .map(line => {
        if (CJK.test(line)) {
          const chars = Array.from(line)
          const surname = chars.length >= 3 ? chars.slice(0, 2).join('') : chars[0]
          const given = chars.length >= 3 ? chars.slice(2).join('') : chars.slice(1).join('')
          return { input: line, family: surname, given, cjk: true, note: chars.length >= 3 ? '按复姓处理（2 字姓）' : '单字姓' }
        }
        const parts = line.split(/[\s,;]+/).filter(Boolean)
        const family = parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? ''
        const given = parts.length > 1 ? parts.slice(0, parts.length - 1).join(' ') : ''
        return { input: line, family: titleCase(family), given: titleCase(given), cjk: false, note: `${parts.length} 段` }
      })
  }, [input])

  const styles = useMemo(
    () =>
      rows.map(r => {
        if (r.cjk) {
          const familyFirst = r.family + r.given
          const givenFirst = r.given + r.family
          return { ...r, familyFirst, givenFirst, chosen: order === 'family-first' ? familyFirst : givenFirst, initials: `${
            r.given ? Array.from(r.given).join('') : r.family[0]
          }` }
        }
        const familyFirst = `${r.family} ${r.given}`.trim()
        const givenFirst = `${r.given} ${r.family}`.trim()
        const initialLetters = `${r.given.charAt(0)}${r.family.charAt(0)}`.toUpperCase()
        const chosen = order === 'family-first' ? familyFirst : givenFirst
        return { ...r, familyFirst, givenFirst, chosen: upper ? chosen.toUpperCase() : chosen, initials: initialLetters }
      }),
    [rows, order, upper]
  )

  const text = useMemo(() => {
    const lines: string[] = []
    for (const r of styles) {
      lines.push(`原文：${r.input}`)
      lines.push(`  姓：${r.family}　名：${r.given}（${r.note}）`)
      lines.push(`  姓在前：${r.familyFirst}`)
      lines.push(`  名在前：${r.givenFirst}`)
      lines.push(`  缩写：${r.initials}`)
      lines.push('')
    }
    lines.push(order === 'family-first' ? '当前采用「姓 名」顺序，适合中文期刊与公文' : '当前采用「名 姓」顺序，适合英文论文与邮件')
    return lines.join('\n').trimEnd()
  }, [styles, order])

  return (
    <ToolLayout title="姓名格式转换" description="中英文姓名在「姓 名」与「名 姓」间转换，并生成首字母缩写与全大写形式。">
      <Panel title="选项">
        <Segmented
          value={order}
          onChange={v => setOrder(v as Order)}
          options={[
            { value: 'given-first', label: '名 姓（英文习惯）' },
            { value: 'family-first', label: '姓 名（中文习惯）' },
          ]}
        />
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <Button variant={upper ? 'primary' : 'ghost'} onClick={() => setUpper(v => !v)}>全部大写：{upper ? '开' : '关'}</Button>
          <span className="faint">英文名会转成首字母大写（Title Case），中文按 2 字复姓处理</span>
        </div>
      </Panel>

      <Panel title="姓名列表">
        <TextBox value={input} onChange={setInput} rows={8} placeholder="每行一个姓名" />
      </Panel>

      <Panel title="转换结果">
        <table className="data-table">
          <thead><tr><th>原文</th><th>姓</th><th>名</th><th>姓在前</th><th>名在前</th><th>缩写</th></tr></thead>
          <tbody>
            {styles.map((r, i) => (
              <tr key={i}>
                <td>{r.input}</td>
                <td className="mono">{r.family}</td>
                <td className="mono">{r.given}</td>
                <td className="mono">{r.familyFirst}</td>
                <td className="mono">{r.givenFirst}</td>
                <td className="mono">{r.initials}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
        <ResultBox value={text} rows={14} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>英文默认把最后一个词当姓氏（John Smith → Smith / John），带中间名的会全部归入名。</li>
          <li>中文 2 个字按单姓拆分，3 个字及以上按 2 字复姓处理，若姓氏是单字（如「张伟明」）请手动确认。</li>
          <li>缩写用于参考文献、图注等场景，中文姓名建议写成「张伟」而非缩写。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
