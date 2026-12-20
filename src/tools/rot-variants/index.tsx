import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = '5' | '13' | '18' | '47'

const rotate = (text: string, kind: Kind) => {
  if (kind === '47') {
    return Array.from(text)
      .map(ch => {
        const c = ch.charCodeAt(0)
        if (c < 33 || c > 126) return ch
        return String.fromCharCode(33 + ((c - 33 + 47) % 94))
      })
      .join('')
  }
  if (kind === '13') {
    return text.replace(/[a-zA-Z]/g, ch => {
      const base = ch <= 'Z' ? 65 : 97
      return String.fromCharCode(base + ((ch.charCodeAt(0) - base + 13) % 26))
    })
  }
  if (kind === '5') {
    return text.replace(/\d/g, d => String((Number(d) + 5) % 10))
  }
  // ROT18 = ROT13 + ROT5
  return rotate(rotate(text, '13'), '5')
}

const DESC: Record<Kind, { name: string; scope: string; note: string }> = {
  '5': { name: 'ROT5', scope: '0–9 十个数字', note: '仅数字环移 5 位：0↔5、1↔6、2↔7、3↔8、4↔9' },
  '13': { name: 'ROT13', scope: 'a–z / A–Z 共 26 个字母', note: '字母环移 13 位，大小写各自独立，连做两次还原' },
  '18': { name: 'ROT18', scope: '字母 + 数字', note: 'ROT13 与 ROT5 的组合，常用于论坛轻度混淆电话号码' },
  '47': { name: 'ROT47', scope: 'ASCII 33–126 共 94 个字符', note: '覆盖符号与数字，中文等非 ASCII 不变' },
}

export default function RotVariantsTool() {
  const [input, setInput] = useState('Hello 2026, ROT 系列密码!')
  const [kind, setKind] = useState<Kind>('13')
  const toast = useToast()

  const encoded = useMemo(() => rotate(input, kind), [input, kind])
  const roundTrip = useMemo(() => rotate(encoded, kind), [encoded, kind])

  const all = useMemo(
    () =>
      (['5', '13', '18', '47'] as Kind[]).map(k => ({
        kind: k,
        name: DESC[k].name,
        out: rotate(input, k),
        reversible: rotate(rotate(input, k), k) === input,
      })),
    [input]
  )

  const text = useMemo(() => {
    const lines: string[] = []
    lines.push(`${DESC[kind].name}：${DESC[kind].note}`)
    lines.push(`作用范围：${DESC[kind].scope}`)
    lines.push('')
    lines.push(`原文：${input}`)
    lines.push(`结果：${encoded}`)
    lines.push(`再次转换：${roundTrip}`)
    lines.push(roundTrip === input ? '✓ 可逆，两次转换还原成功' : '✗ 未能还原（含范围外字符属正常）')
    lines.push('')
    lines.push('四种变体同时对照：')
    for (const a of all) lines.push(`  ${a.name}\t${a.out}`)
    return lines.join('\n')
  }, [input, encoded, roundTrip, kind, all])

  return (
    <ToolLayout title="ROT 变体密码" description="ROT5 / ROT13 / ROT18 / ROT47 四种轮转，同一函数即编码即解码，并给出四种变体对照。">
      <Panel title="变体">
        <Segmented
          value={kind}
          onChange={v => setKind(v as Kind)}
          options={[
            { value: '13', label: 'ROT13' },
            { value: '5', label: 'ROT5' },
            { value: '18', label: 'ROT18' },
            { value: '47', label: 'ROT47' },
          ]}
        />
        <div className="faint" style={{ marginTop: 8 }}>
          {DESC[kind].name}：{DESC[kind].note}（范围：{DESC[kind].scope}）
        </div>
      </Panel>

      <Panel title="输入">
        <TextBox value={input} onChange={setInput} rows={6} />
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            onClick={() => {
              void copyText(encoded)
              toast('已复制', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={encoded} rows={6} />
      </Panel>

      <Panel title="四种变体对照">
        <table className="data-table">
          <thead><tr><th>变体</th><th>结果</th><th>可逆</th></tr></thead>
          <tbody>
            {all.map(a => (
              <tr key={a.kind}>
                <td className="mono">{a.name}</td>
                <td className="mono">{a.out}</td>
                <td className="mono">{a.reversible ? '✓' : '部分'}</td>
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
        <ResultBox value={text} rows={16} />
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
          <li>四种轮转都是自反的：再执行一次就回到原文，所以「加密」「解密」是同一个按钮。</li>
          <li>ROT13 只动字母，是 Usenet 时代防剧透的经典手段；ROT5 只动数字；ROT18 是两者叠加。</li>
          <li>它们都不具备任何密码学强度，只是轻度混淆，不能用于保护真实敏感数据。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
